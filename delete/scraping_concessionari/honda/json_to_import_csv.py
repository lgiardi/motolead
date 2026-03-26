#!/usr/bin/env python3
"""
Da JSON scrape Honda → 3 CSV + SQL (auth, utenti, update FK).
Solo libreria standard. Esempio:

  python3 scraping_concessionari/honda/json_to_import_csv.py \\
    scraping_concessionari/honda/output/dealers-first10.json \\
    --out-dir utils/honda-import-primi10 \\
    --password 'PasswordInizialeSicura123'

Con --password genera anche 00_auth_e_utenti.sql (auth.users, auth.identities, public.utenti).
Usa --no-auth per non generare quel file.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def marca_chiave_fonti(dealer: dict[str, Any], ml: dict[str, Any]) -> str:
    """Nome marca per chiave in fonti_marca_sito e marche_config (es. Honda, Yamaha)."""
    m = (dealer.get("marca") or ml.get("marca") or "").strip()
    return (m[:80] if m else "Marca") or "Marca"


def build_marche_and_tipo(
    dealer: dict[str, Any], ml: dict[str, Any], marca: str
) -> tuple[list[dict[str, Any]], list[str], list[str], str, bool, bool]:
    fad = dealer.get("fad_vendita_assistenza") or ml.get("fad_vendita_assistenza") or {}
    tipo_ml = (ml.get("tipo_concessionario") or dealer.get("tipo_concessionario_motolead") or "selezionato").strip()

    ha_v = bool(fad.get("ha_sezione_vendita", True))
    ha_a = bool(fad.get("ha_sezione_assistenza", True))

    if tipo_ml == "ufficiale":
        qv = "ufficiale"
    elif tipo_ml == "officina_autorizzata":
        qv = None
    else:
        qv = "rivenditore_selezionato"

    vendita = bool(ha_v and qv is not None)
    assistenza = bool(ha_a)

    if tipo_ml == "officina_autorizzata" or (not vendita and assistenza):
        row = {
            "marca": marca,
            "qualifica": "officina_autorizzata",
            "qualifica_assistenza": "officina_autorizzata",
            "vendita": False,
            "assistenza": True,
        }
        uff: list[str] = []
        sel: list[str] = []
        tipo_db = "selezionato"
    elif vendita and assistenza:
        row = {
            "marca": marca,
            "qualifica": qv,
            "qualifica_vendita": qv,
            "qualifica_assistenza": "officina_autorizzata",
            "vendita": True,
            "assistenza": True,
        }
        uff = [marca] if qv == "ufficiale" else []
        sel = [marca] if qv == "rivenditore_selezionato" else []
        tipo_db = "ufficiale" if qv == "ufficiale" else "selezionato"
    elif vendita:
        row = {
            "marca": marca,
            "qualifica": qv,
            "qualifica_vendita": qv,
            "vendita": True,
            "assistenza": False,
        }
        uff = [marca] if qv == "ufficiale" else []
        sel = [marca] if qv == "rivenditore_selezionato" else []
        tipo_db = "ufficiale" if qv == "ufficiale" else "selezionato"
    else:
        row = {
            "marca": marca,
            "qualifica": "officina_autorizzata",
            "qualifica_assistenza": "officina_autorizzata",
            "vendita": False,
            "assistenza": True,
        }
        uff, sel = [], []
        tipo_db = "selezionato"

    return [row], uff, sel, tipo_db, vendita or row.get("vendita") is True, assistenza


def norm_prov(sigla: str | None) -> str:
    if not sigla:
        return ""
    s = str(sigla).strip().upper()
    if len(s) == 2:
        return s
    return s[:2] if len(s) > 2 else s


def infer_prefisso_from_display(disp: str | None) -> str:
    s = (disp or "").strip()
    if not s:
        return ""
    first = s.split()[0]
    dig = re.sub(r"\D", "", first)
    if 2 <= len(dig) <= 6:
        return dig
    return ""


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("json_path", type=Path)
    ap.add_argument("--out-dir", type=Path, default=Path("utils/honda-import-primi10"))
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument(
        "--password",
        default="",
        help="Password iniziale comune per tutti gli account (genera 00_auth_e_utenti.sql)",
    )
    ap.add_argument("--no-auth", action="store_true", help="Non generare 00_auth_e_utenti.sql")
    args = ap.parse_args()

    if not args.json_path.is_file():
        print(f"Manca il file: {args.json_path}", file=sys.stderr)
        return 1

    data = json.loads(args.json_path.read_text(encoding="utf-8"))
    dealers = data.get("dealers") or []
    if args.limit and args.limit > 0:
        dealers = dealers[: args.limit]

    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f+00")

    rows_c: list[dict[str, Any]] = []
    rows_o: list[dict[str, Any]] = []
    rows_s: list[dict[str, Any]] = []

    for d in dealers:
        ml = d.get("motolead") or {}
        conc_id = str(uuid.uuid4())
        org_id = str(uuid.uuid4())
        sede_id = str(uuid.uuid4())

        nome = (ml.get("nome") or "Dealer").strip()[:500]
        rs = (ml.get("ragione_sociale_scheda") or nome).strip()[:500]
        marca_k = marca_chiave_fonti(d, ml)
        url_scheda = (
            d.get("url")
            or ml.get("url_scheda_marca")
            or ml.get("url_scheda_honda")
            or ml.get("url_scheda")
            or ""
        )
        mail_honda_raw = (ml.get("mail_siti_ufficiali") or "").strip().lower()
        email = mail_honda_raw
        if not email or "@" not in email:
            cod = (ml.get("codice_honda") or ml.get("codice_marca") or d.get("codice_honda") or "")
            if not cod:
                m = re.search(r"/(S\d+)\.html", str(url_scheda), re.I)
                cod = m.group(1) if m else "X"
            cod = str(cod).replace("S", "s")
            slug_m = "".join(c for c in marca_k.lower() if c.isalnum()) or "marca"
            email = f"{slug_m}.{cod}@import.motolead.local"
        mail_sito = (ml.get("mail_siti_ufficiali") or "").strip() or None
        fonti: dict[str, Any] = {}
        raw_fonti = ml.get("fonti_marca_sito") or d.get("fonti_marca_sito")
        if isinstance(raw_fonti, dict):
            for k, v in raw_fonti.items():
                if isinstance(v, dict) and k:
                    fonti[str(k)[:80]] = v
        fonti[marca_k] = {"url_scheda": url_scheda, "email_sito": mail_sito}

        marche_cfg, uff, sel, tipo_db, off_v, off_a = build_marche_and_tipo(d, ml, marca_k)

        cap = str(ml.get("cap") or "").strip() or None
        via = (ml.get("via") or "").strip()
        civ = (ml.get("numero_civico") or "").strip() or None
        citta = (ml.get("comune") or ml.get("citta") or "").strip()
        prov = norm_prov(ml.get("provincia"))
        reg = (ml.get("regione") or "").strip()
        pref_stored = str(ml.get("prefisso_telefono") or "").strip()
        tel_body = str(ml.get("telefono") or "").strip()
        tel_disp = (ml.get("telefono_display") or "").strip()
        if not tel_disp and pref_stored and tel_body:
            tel_disp = f"{pref_stored} {tel_body}".strip()
        elif not tel_disp and tel_body:
            tel_disp = tel_body
        elif not tel_disp and pref_stored:
            tel_disp = pref_stored
        pref = pref_stored or infer_prefisso_from_display(tel_disp) or "010"

        rows_c.append(
            {
                "id": conc_id,
                "nome": nome,
                "email": email,
                "telefono": tel_disp or "",
                "citta": citta,
                "provincia": prov,
                "regione": reg,
                "status": "pending",
                "created_at": now,
                "updated_at": now,
                "tipo_concessionario": tipo_db,
                "via": via,
                "user_id": conc_id,
                "ragione_sociale": rs,
                "cap": cap or "",
                "marche_ufficiali": json.dumps(uff, ensure_ascii=False),
                "numero_civico": civ or "",
                "prefisso_telefono": pref,
                "ruoli_per_marca": "{}",
                "fonti_marca_sito": json.dumps(fonti, ensure_ascii=False),
                "organizzazione_id": "",
                "partita_iva": "",
                "codice_rea": "",
                "codice_sdi": "",
                "marche_selezionate": json.dumps(sel, ensure_ascii=False),
                "marche_config": json.dumps(marche_cfg, ensure_ascii=False),
            }
        )

        rows_o.append(
            {
                "id": org_id,
                "user_id": conc_id,
                "nome": nome,
                "email": email,
                "ragione_sociale": rs,
                "partita_iva": "",
                "codice_rea": "",
                "codice_sdi": "",
                "fatt_via": via,
                "fatt_numero_civico": civ or "",
                "fatt_cap": cap or "",
                "fatt_citta": citta,
                "fatt_provincia": prov,
                "fatt_regione": reg,
                "created_at": now,
                "updated_at": now,
            }
        )

        rows_s.append(
            {
                "id": sede_id,
                "organizzazione_id": org_id,
                "nome": nome,
                "legacy_concessionario_id": conc_id,
                "via": via,
                "cap": cap or "",
                "citta": citta,
                "provincia": prov,
                "regione": reg,
                "numero_civico": civ or "",
                "telefono": tel_disp or "",
                "prefisso_telefono": pref,
                "tipo_concessionario": tipo_db,
                "status": "pending",
                "marche_ufficiali": json.dumps(uff, ensure_ascii=False),
                "marche_selezionate": json.dumps(sel, ensure_ascii=False),
                "ruoli_per_marca": "{}",
                "fonti_marca_sito": json.dumps(fonti, ensure_ascii=False),
                "offre_vendita": str(off_v).lower(),
                "offre_assistenza": str(off_a).lower(),
                "offre_noleggio": "false",
                "telefono_vendita": "",
                "email_vendita": "",
                "telefono_assistenza": "",
                "email_assistenza": "",
                "created_at": now,
                "updated_at": now,
                "marche_config": json.dumps(marche_cfg, ensure_ascii=False),
            }
        )

    args.out_dir.mkdir(parents=True, exist_ok=True)

    if args.password and not args.no_auth:
        pwd_esc = args.password.replace("'", "''")
        auth_lines = [
            "-- =============================================================================",
            "-- Account login: auth.users + auth.identities + public.utenti",
            "-- Esegui PRIMA degli import CSV 01–03 (stessi id dei concessionari).",
            "-- Se auth.users non ha is_sso_user / is_anonymous, rimuovi quelle colonne dall'INSERT.",
            "-- =============================================================================",
            "",
            "BEGIN;",
            "",
            "SET LOCAL search_path TO public, extensions;",
            "",
            "CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;",
            "",
            "WITH inst AS (",
            "  SELECT COALESCE(",
            "    (SELECT instance_id FROM auth.users LIMIT 1),",
            "    (SELECT id FROM auth.instances LIMIT 1)",
            "  ) AS instance_id",
            ")",
            "INSERT INTO auth.users (",
            "  instance_id, id, aud, role, email, encrypted_password,",
            "  email_confirmed_at, recovery_sent_at, last_sign_in_at,",
            "  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,",
            "  confirmation_token, email_change, email_change_token_new, recovery_token,",
            "  is_sso_user, is_anonymous",
            ")",
            "SELECT",
            "  inst.instance_id,",
            "  s.id::uuid,",
            "  'authenticated',",
            "  'authenticated',",
            "  s.email,",
            f"  extensions.crypt('{pwd_esc}', extensions.gen_salt('bf')),",
            "  now(), now(), now(),",
            "  '{\"provider\":\"email\",\"providers\":[\"email\"]}'::jsonb,",
            "  '{}'::jsonb,",
            "  now(), now(),",
            "  '', '', '', '',",
            "  false, false",
            "FROM (VALUES",
        ]
        for i, r in enumerate(rows_c):
            comma = "," if i < len(rows_c) - 1 else ""
            e = r["email"].replace("'", "''")
            auth_lines.append(f"  ('{r['id']}'::uuid, '{e}'){comma}")
        auth_lines += [
            ") AS s(id, email)",
            "CROSS JOIN inst",
            "WHERE inst.instance_id IS NOT NULL;",
            "",
            "INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)",
            "SELECT gen_random_uuid(), s.id::uuid, jsonb_build_object('sub', s.id::text, 'email', s.email),",
            "  'email', s.id::text, now(), now(), now()",
            "FROM (VALUES",
        ]
        for i, r in enumerate(rows_c):
            comma = "," if i < len(rows_c) - 1 else ""
            e = r["email"].replace("'", "''")
            auth_lines.append(f"  ('{r['id']}'::uuid, '{e}'){comma}")
        auth_lines += [
            ") AS s(id, email);",
            "",
            "INSERT INTO public.utenti (id, nome, email, user_type)",
            "SELECT s.id::uuid, s.nome, s.email, 'concessionario'",
            "FROM (VALUES",
        ]
        for i, r in enumerate(rows_c):
            comma = "," if i < len(rows_c) - 1 else ""
            nome_esc = r["nome"].replace("'", "''")
            e = r["email"].replace("'", "''")
            auth_lines.append(f"  ('{r['id']}'::uuid, '{nome_esc}', '{e}'){comma}")
        auth_lines += [
            ") AS s(id, nome, email);",
            "",
            "COMMIT;",
            "",
        ]
        p_auth = args.out_dir / "00_auth_e_utenti.sql"
        p_auth.write_text("\n".join(auth_lines), encoding="utf-8")
        print(p_auth, file=sys.stderr)
    elif not args.no_auth and not args.password:
        print(
            "Suggerimento: passa --password '...' per generare 00_auth_e_utenti.sql (login dealer).",
            file=sys.stderr,
        )

    def write_csv(name: str, fieldnames: list[str], rows: list[dict[str, Any]]) -> None:
        path = args.out_dir / name
        with path.open("w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=fieldnames, extrasaction="ignore")
            w.writeheader()
            w.writerows(rows)
        print(path, len(rows), file=sys.stderr)

    write_csv(
        "01_concessionari.csv",
        [
            "id",
            "nome",
            "email",
            "telefono",
            "citta",
            "provincia",
            "regione",
            "status",
            "created_at",
            "updated_at",
            "tipo_concessionario",
            "via",
            "user_id",
            "ragione_sociale",
            "cap",
            "marche_ufficiali",
            "numero_civico",
            "prefisso_telefono",
            "ruoli_per_marca",
            "fonti_marca_sito",
            "organizzazione_id",
            "partita_iva",
            "codice_rea",
            "codice_sdi",
            "marche_selezionate",
            "marche_config",
        ],
        rows_c,
    )

    write_csv(
        "02_concessionario_organizzazioni.csv",
        [
            "id",
            "user_id",
            "nome",
            "email",
            "ragione_sociale",
            "partita_iva",
            "codice_rea",
            "codice_sdi",
            "fatt_via",
            "fatt_numero_civico",
            "fatt_cap",
            "fatt_citta",
            "fatt_provincia",
            "fatt_regione",
            "created_at",
            "updated_at",
        ],
        rows_o,
    )

    write_csv(
        "03_concessionario_sedi.csv",
        [
            "id",
            "organizzazione_id",
            "nome",
            "legacy_concessionario_id",
            "via",
            "cap",
            "citta",
            "provincia",
            "regione",
            "numero_civico",
            "telefono",
            "prefisso_telefono",
            "tipo_concessionario",
            "status",
            "marche_ufficiali",
            "marche_selezionate",
            "ruoli_per_marca",
            "fonti_marca_sito",
            "offre_vendita",
            "offre_assistenza",
            "offre_noleggio",
            "telefono_vendita",
            "email_vendita",
            "telefono_assistenza",
            "email_assistenza",
            "created_at",
            "updated_at",
            "marche_config",
        ],
        rows_s,
    )

    # SQL snippet to link organizzazione_id after import
    sql_path = args.out_dir / "04_update_concessionari_organizzazione_id.sql"
    lines = [
        "-- Esegui DOPO import CSV 01–03. Collega concessionari.organizzazione_id.",
        "BEGIN;",
    ]
    for r in rows_c:
        oid = next(x["id"] for x in rows_o if x["user_id"] == r["id"])
        lines.append(
            f"UPDATE public.concessionari SET organizzazione_id = '{oid}'::uuid, updated_at = now() "
            f"WHERE id = '{r['id']}'::uuid AND organizzazione_id IS NULL;"
        )
    lines.append("COMMIT;")
    sql_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(sql_path, file=sys.stderr)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
