#!/usr/bin/env python3
"""
Genera SQL per import batch concessionari Honda da JSON prodotto da:
  python3 scraping_concessionari/honda/scrape_honda_dealers.py --out dealers.json

Uso:
  python3 sql/import-honda/generate_import_sql.py dealers.json --password 'LaTuaPasswordSicura' \\
    --out sql/import-honda/generated-import.sql

Opzioni:
  --email-domain  dominio se manca mail sullo scraper (default: import.motolead.local)
  --limit N       solo prime N righe (test)
  --skip-auth     genera solo INSERT concessionari+org+sedi (UUID già esistenti in auth — avanzato)

L'SQL include: auth.users, auth.identities, concessionari, utenti, organizzazioni, sede principale.
Esegui in Supabase SQL Editor in una transazione. Verifica instance_id (vedi README).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import uuid
from pathlib import Path
from typing import Any


def sql_str(s: str | None) -> str:
    if s is None or s == "":
        return "NULL"
    return "'" + str(s).replace("'", "''") + "'"


def sql_jsonb(obj: Any) -> str:
    raw = json.dumps(obj, ensure_ascii=False)
    tag = "j"
    while f"${tag}$" in raw:
        tag += "x"
    return f"${tag}${raw}${tag}$::jsonb"


def marca_chiave_fonti(dealer: dict[str, Any], ml: dict[str, Any]) -> str:
    m = (dealer.get("marca") or ml.get("marca") or "").strip()
    return (m[:80] if m else "Marca") or "Marca"


def pick_email(dealer: dict[str, Any], ml: dict[str, Any], codice: str | None, domain: str) -> str:
    mail = (ml.get("mail_siti_ufficiali") or "").strip().lower()
    if mail and "@" in mail and not mail.startswith("noreply"):
        return mail
    c = (codice or "X").replace("S", "s").lower()
    mk = marca_chiave_fonti(dealer, ml)
    slug = "".join(ch for ch in mk.lower() if ch.isalnum()) or "marca"
    return f"{slug}.{c}@{domain}"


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


def norm_cap(cap: Any) -> str | None:
    if cap is None:
        return None
    s = str(cap).strip()
    return s or None


def norm_prov(sigla: Any) -> str | None:
    """Sigla provincia a 2 lettere maiuscole (allineato a import_dealers_admin / json_to_import_csv)."""
    if sigla is None or sigla == "":
        return None
    s = str(sigla).strip().upper()
    if len(s) == 2:
        return s
    return (s[:2] if len(s) > 2 else s) or None


def infer_prefisso_from_display(disp: Any) -> str:
    s = str(disp or "").strip()
    if not s:
        return ""
    first = s.split()[0]
    dig = re.sub(r"\D", "", first)
    if 2 <= len(dig) <= 6:
        return dig
    return ""


def main() -> int:
    ap = argparse.ArgumentParser(description="JSON Honda → SQL import Motolead")
    ap.add_argument("json_path", type=Path, help="File JSON da scrape_honda_dealers.py")
    ap.add_argument("--password", required=True, help="Password iniziale per tutti gli account creati")
    ap.add_argument("--out", type=Path, default=None, help="Scrive SQL su file (altrimenti stdout)")
    ap.add_argument("--email-domain", default="import.motolead.local", help="Dominio email sintetica")
    ap.add_argument("--limit", type=int, default=0, help="0 = tutte le righe")
    ap.add_argument("--skip-auth", action="store_true", help="Solo concessionari/org/sedi (no auth)")
    args = ap.parse_args()

    if not args.json_path.is_file():
        print(f"File non trovato: {args.json_path}", file=sys.stderr)
        return 1

    data = json.loads(args.json_path.read_text(encoding="utf-8"))
    dealers = data.get("dealers") or []
    if args.limit and args.limit > 0:
        dealers = dealers[: args.limit]

    rows: list[dict[str, Any]] = []
    seen_emails: set[str] = set()
    for d in dealers:
        ml = d.get("motolead") or {}
        sched_url = (
            d.get("url")
            or ml.get("url_scheda_marca")
            or ml.get("url_scheda_honda")
            or ml.get("url_scheda")
            or ""
        )
        codice = ml.get("codice_honda") or ml.get("codice_marca") or d.get("codice_honda")
        if not codice and sched_url:
            mm = re.search(r"/(S\d+)\.html", str(sched_url), re.I)
            codice = mm.group(1).upper() if mm else None
        nome = (ml.get("nome") or ml.get("ragione_sociale_scheda") or "Honda Dealer").strip()
        rs = (ml.get("ragione_sociale_scheda") or nome).strip()
        email = pick_email(d, ml, codice, args.email_domain)
        base = email.split("@")[0]
        dom = email.split("@", 1)[1]
        e = email
        n = 0
        while e.lower() in seen_emails:
            n += 1
            e = f"{base}+{n}@{dom}"
        seen_emails.add(e.lower())

        uid = str(uuid.uuid4())
        marca_k = marca_chiave_fonti(d, ml)
        marche_cfg, uff, sel, tipo_db, off_v, off_a = build_marche_and_tipo(d, ml, marca_k)
        url_scheda = sched_url
        mail_sito = (ml.get("mail_siti_ufficiali") or "").strip() or None
        fonti: dict[str, Any] = {}
        raw_fonti = ml.get("fonti_marca_sito") or d.get("fonti_marca_sito")
        if isinstance(raw_fonti, dict):
            for k, v in raw_fonti.items():
                if isinstance(v, dict) and k:
                    fonti[str(k)[:80]] = v
        fonti[marca_k] = {"url_scheda": url_scheda, "email_sito": mail_sito}

        pref_raw = ml.get("prefisso_telefono")
        tel = ml.get("telefono")
        tel_disp = (ml.get("telefono_display") or "").strip()
        if not tel_disp and pref_raw and tel:
            tel_disp = f"{pref_raw} {tel}".strip()
        elif not tel_disp and tel:
            tel_disp = str(tel)
        pref_out = (
            (str(pref_raw).strip() if pref_raw else "")
            or infer_prefisso_from_display(tel_disp)
            or "010"
        )

        rows.append(
            {
                "id": uid,
                "email": e,
                "nome": nome[:500],
                "ragione_sociale": rs[:500],
                "citta": ml.get("comune") or ml.get("citta"),
                "provincia": norm_prov(ml.get("provincia")),
                "regione": ml.get("regione"),
                "via": ml.get("via"),
                "numero_civico": ml.get("numero_civico"),
                "cap": norm_cap(ml.get("cap")),
                "telefono": tel_disp or None,
                "prefisso_telefono": pref_out,
                "tipo_concessionario": tipo_db,
                "marche_config": marche_cfg,
                "marche_ufficiali": uff,
                "marche_selezionate": sel,
                "fonti_marca_sito": fonti,
                "offre_vendita": off_v,
                "offre_assistenza": off_a,
                "codice_honda": codice,
            }
        )

    if not rows:
        print("Nessun dealer nel JSON (chiave dealers vuota).", file=sys.stderr)
        return 1

    lines: list[str] = [
        "-- =============================================================================",
        "-- Import concessionari Honda (generato da sql/import-honda/generate_import_sql.py)",
        f"-- Righe: {len(rows)}",
        "-- =============================================================================",
        "-- Prima di eseguire:",
        "-- 1) Controlla che auth.users abbia instance_id (altrimenti la CTE inst fallisce).",
        "-- 2) Se mancano colonne is_sso_user / is_anonymous su auth.users, rimuovi quelle colonne",
        "--    dagli INSERT qui sotto (come nel seed-10-honda-genova-concessionari.sql).",
        "-- 3) Cambia password: rigenera questo file con --password oppure sostituisci nel SQL.",
        "-- 4) Conferma che esistono colonne marche_config, fonti_marca_sito (vedi concessionario_org_sede.sql).",
        "-- =============================================================================",
        "",
        "BEGIN;",
        "",
        "SET LOCAL search_path TO public, extensions;",
        "",
        "CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;",
        "",
    ]

    pwd_esc = args.password.replace("'", "''")

    if not args.skip_auth:
        lines += [
            "WITH inst AS (",
            "  SELECT COALESCE(",
            "    (SELECT instance_id FROM auth.users LIMIT 1),",
            "    (SELECT id FROM auth.instances LIMIT 1)",
            "  ) AS instance_id",
            "),",
            "src AS (",
            "  SELECT * FROM (VALUES",
        ]
        for i, r in enumerate(rows):
            comma = "," if i < len(rows) - 1 else ""
            lines.append(
                f"    ({sql_str(r['id'])}::uuid, {sql_str(r['email'])}, {sql_str(r['nome'])}, "
                f"{sql_str(r['ragione_sociale'])}, {sql_str(r['citta'])}, {sql_str(r['provincia'])}, "
                f"{sql_str(r['regione'])}, {sql_str(r['via'])}, {sql_str(r['numero_civico'])}, "
                f"{sql_str(r['cap'])}, {sql_str(r['telefono'])}, {sql_str(r['prefisso_telefono'])}, "
                f"{sql_str(r['tipo_concessionario'])}, {sql_jsonb(r['marche_config'])}, "
                f"{sql_jsonb(r['marche_ufficiali'])}, {sql_jsonb(r['marche_selezionate'])}, "
                f"{sql_jsonb(r['fonti_marca_sito'])}){comma}"
            )
        lines += [
            "  ) AS t(id, email, nome, ragione_sociale, citta, provincia, regione, via, numero_civico, cap, telefono, prefisso_telefono, tipo_concessionario, marche_config, marche_ufficiali, marche_selezionate, fonti_marca_sito)",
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
            "  s.id,",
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
            "FROM inst CROSS JOIN src s",
            "WHERE inst.instance_id IS NOT NULL;",
            "",
            "INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)",
            "SELECT gen_random_uuid(), s.id, jsonb_build_object('sub', s.id::text, 'email', s.email),",
            "  'email', s.id::text, now(), now(), now()",
            "FROM (VALUES",
        ]
        for i, r in enumerate(rows):
            comma = "," if i < len(rows) - 1 else ""
            lines.append(f"  ({sql_str(r['id'])}::uuid, {sql_str(r['email'])}){comma}")
        lines += [
            ") AS s(id, email);",
            "",
        ]

    lines += [
        "INSERT INTO public.concessionari (",
        "  id, user_id, nome, email, citta, provincia, regione, via, cap, numero_civico,",
        "  status, ragione_sociale, telefono, prefisso_telefono, tipo_concessionario,",
        "  marche_ufficiali, marche_selezionate, marche_config, fonti_marca_sito",
        ")",
        "SELECT",
        "  s.id, s.id, s.nome, s.email, s.citta, s.provincia, s.regione, s.via, s.cap, s.numero_civico,",
        "  'pending', s.ragione_sociale, s.telefono, s.prefisso_telefono, s.tipo_concessionario,",
        "  s.marche_ufficiali, s.marche_selezionate, s.marche_config, s.fonti_marca_sito",
        "FROM (VALUES",
    ]
    for i, r in enumerate(rows):
        comma = "," if i < len(rows) - 1 else ""
        lines.append(
            f"  ({sql_str(r['id'])}::uuid, {sql_str(r['email'])}, {sql_str(r['nome'])}, "
            f"{sql_str(r['ragione_sociale'])}, {sql_str(r['citta'])}, {sql_str(r['provincia'])}, "
            f"{sql_str(r['regione'])}, {sql_str(r['via'])}, {sql_str(r['cap'])}, {sql_str(r['numero_civico'])}, "
            f"{sql_str(r['telefono'])}, {sql_str(r['prefisso_telefono'])}, {sql_str(r['tipo_concessionario'])}, "
            f"{sql_jsonb(r['marche_ufficiali'])}, {sql_jsonb(r['marche_selezionate'])}, "
            f"{sql_jsonb(r['marche_config'])}, {sql_jsonb(r['fonti_marca_sito'])}){comma}"
        )
    lines += [
        ") AS s(id, email, nome, ragione_sociale, citta, provincia, regione, via, cap, numero_civico, telefono, prefisso_telefono, tipo_concessionario, marche_ufficiali, marche_selezionate, marche_config, fonti_marca_sito);",
        "",
        "INSERT INTO public.utenti (id, nome, email, user_type)",
        "SELECT s.id, s.nome, s.email, 'concessionario'",
        "FROM (VALUES",
    ]
    for i, r in enumerate(rows):
        comma = "," if i < len(rows) - 1 else ""
        lines.append(f"  ({sql_str(r['id'])}::uuid, {sql_str(r['nome'])}, {sql_str(r['email'])}){comma}")
    lines += [
        ") AS s(id, nome, email);",
        "",
        "INSERT INTO public.concessionario_organizzazioni (",
        "  id, user_id, nome, email, ragione_sociale, created_at, updated_at",
        ")",
        "SELECT",
        "  gen_random_uuid(), c.id, c.nome, c.email, c.ragione_sociale, now(), now()",
        "FROM public.concessionari c",
        "WHERE c.id IN (SELECT x.id FROM (VALUES",
    ]
    for i, r in enumerate(rows):
        comma = "," if i < len(rows) - 1 else ""
        lines.append(f"  ({sql_str(r['id'])}::uuid){comma}")
    lines += [
        ") AS x(id)",
        ")",
        "  AND NOT EXISTS (SELECT 1 FROM public.concessionario_organizzazioni o WHERE o.user_id = c.id);",
        "",
        "UPDATE public.concessionari c",
        "SET organizzazione_id = o.id, updated_at = now()",
        "FROM public.concessionario_organizzazioni o",
        "WHERE c.user_id = o.user_id AND c.organizzazione_id IS NULL",
        "  AND c.id IN (SELECT x.id FROM (VALUES",
    ]
    for i, r in enumerate(rows):
        comma = "," if i < len(rows) - 1 else ""
        lines.append(f"  ({sql_str(r['id'])}::uuid){comma}")
    lines += [
        ") AS x(id)",
        ");",
        "",
        "INSERT INTO public.concessionario_sedi (",
        "  id, organizzazione_id, nome, legacy_concessionario_id,",
        "  via, cap, citta, provincia, regione, numero_civico,",
        "  telefono, prefisso_telefono, tipo_concessionario, status,",
        "  marche_ufficiali, marche_selezionate, ruoli_per_marca, fonti_marca_sito, marche_config,",
        "  offre_vendita, offre_assistenza,",
        "  created_at, updated_at",
        ")",
        "SELECT",
        "  gen_random_uuid(), o.id, c.nome, c.id,",
        "  c.via, c.cap::text, c.citta, c.provincia, c.regione, c.numero_civico,",
        "  c.telefono, c.prefisso_telefono, c.tipo_concessionario, 'pending',",
        "  c.marche_ufficiali, c.marche_selezionate, '{}'::jsonb, c.fonti_marca_sito, c.marche_config,",
        "  v.offre_vendita, v.offre_assistenza,",
        "  now(), now()",
        "FROM public.concessionari c",
        "INNER JOIN public.concessionario_organizzazioni o ON o.user_id = c.user_id",
        "INNER JOIN (VALUES",
    ]
    for i, r in enumerate(rows):
        comma = "," if i < len(rows) - 1 else ""
        lines.append(
            f"  ({sql_str(r['id'])}::uuid, {str(r['offre_vendita']).upper()}, {str(r['offre_assistenza']).upper()}){comma}"
        )
    lines += [
        ") AS v(id, offre_vendita, offre_assistenza) ON v.id = c.id",
        "WHERE NOT EXISTS (SELECT 1 FROM public.concessionario_sedi s WHERE s.legacy_concessionario_id = c.id);",
        "",
        "COMMIT;",
        "",
    ]

    text = "\n".join(lines)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text, encoding="utf-8")
        print(f"Scritto {args.out} ({len(rows)} concessionari)", file=sys.stderr)
    else:
        print(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
