#!/usr/bin/env python3
"""
Scarica la lista concessionari/officine moto da honda.it e le schede Sxxxxx.html.
Allineato a server/utils/italianProvinciaToRegione.ts per il campo regione.
"""
from __future__ import annotations

import argparse
import html as html_lib
import json
import re
import string
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any
from urllib.parse import urljoin, urlparse

LIST_URL_DEFAULT = "https://www.honda.it/motorcycles/dealers.html"
USER_AGENT = "MotoleadScraper/1.0 (+https://github.com/motolead)"

REPO_ROOT = Path(__file__).resolve().parents[2]
TS_PROVINCE = REPO_ROOT / "server/utils/italianProvinciaToRegione.ts"


def load_sigla_to_regione(ts_path: Path) -> dict[str, str]:
    if not ts_path.is_file():
        raise FileNotFoundError(f"Manca il file province: {ts_path}")
    text = ts_path.read_text(encoding="utf-8")
    out: dict[str, str] = {}
    for line in text.splitlines():
        m = re.search(r"sigla: '([A-Z]{2})'", line)
        if not m:
            continue
        sigla = m.group(1)
        if "regione: \"" in line:
            mr = re.search(r'regione: "([^"]*)"', line)
        else:
            mr = re.search(r"regione: '([^']*)'", line)
        if mr:
            out[sigla] = mr.group(1)
    return out


def http_get(url: str, timeout: float = 30.0) -> str:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": USER_AGENT, "Accept-Language": "it-IT,it;q=0.9"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
    return raw.decode("utf-8", errors="replace")


def extract_list_urls(html: str, list_url: str) -> list[str]:
    base = f"{urlparse(list_url).scheme}://{urlparse(list_url).netloc}"
    seen: list[str] = []
    dup = set()
    for m in re.finditer(
        r'href=["\']((?:https://www\.honda\.it)?/motorcycles/dealers/S\d+\.html)["\']',
        html,
        re.I,
    ):
        path = m.group(1)
        if path.startswith("http"):
            full = path
        else:
            full = urljoin(base, path)
        if full not in dup:
            dup.add(full)
            seen.append(full)
    return seen


def itemprop_content(html: str, name: str) -> str | None:
    pat = rf'<[^>]+itemprop=["\']{re.escape(name)}["\'][^>]*>([^<]*)</'
    m = re.search(pat, html, re.I | re.DOTALL)
    if not m:
        inner = rf'itemprop=["\']{re.escape(name)}["\'][^>]*content=["\']([^"\']*)["\']'
        m2 = re.search(inner, html, re.I)
        return html_lib.unescape(m2.group(1).strip()) if m2 else None
    return html_lib.unescape(re.sub(r"\s+", " ", m.group(1)).strip()) or None


def meta_og_title(html: str) -> str | None:
    m = re.search(
        r'<meta\s+property=["\']og:title["\']\s+content=["\']([^"\']*)["\']',
        html,
        re.I,
    )
    return html_lib.unescape(m.group(1).strip()) if m else None


def dealer_type_label(html: str) -> str | None:
    m = re.search(
        r'<div class="dealer-type">\s*<strong>([^<]+)</strong>',
        html,
        re.I | re.DOTALL,
    )
    return html_lib.unescape(m.group(1).strip()) if m else None


def extract_mailto(html: str) -> str | None:
    for m in re.finditer(r'href=["\']mailto:([^"\'?#]+)', html, re.I):
        addr = html_lib.unescape(m.group(1).strip())
        if "@" in addr:
            return addr.lower()
    return None


# Host / brand da escludere quando si cerca il sito del concessionario
_DEALER_WEB_DENY_HOST_SUBSTR = (
    "google",
    "facebook.com",
    "instagram.com",
    "youtube.com",
    "twitter.com",
    "tiktok.com",
    "iubenda.com",
    "honda.it",
    "hondaitalia.com",
    "hondanews",
    "global.honda",
    "honda-parts",
    "redmoto.it",
    "linkedin.com",
    "maps.googleapis.com",
)


def _is_dealer_external_website_url(raw: str) -> bool:
    low = raw.lower()
    if low.startswith(("mailto:", "tel:")):
        return False
    try:
        host = urlparse(raw).netloc.lower()
    except ValueError:
        return False
    if not host:
        return False
    return not any(anyfrag in host for anyfrag in _DEALER_WEB_DENY_HOST_SUBSTR)


def dominio_solo_da_url(raw: str | None) -> str | None:
    """
    Solo dominio registrabile: minuscolo, senza schema, path, query e prefisso www.
    Es. http://www.januaservice.com/path → januaservice.com
    """
    if not raw:
        return None
    s = str(raw).strip()
    if not s:
        return None
    if "://" not in s:
        s = f"https://{s.lstrip('/')}"
    try:
        p = urlparse(s)
    except ValueError:
        return None
    host = (p.netloc or "").strip().lower()
    if not host:
        seg = (p.path or "").strip("/").split("/")[0]
        if seg and "." in seg:
            host = seg.lower()
    if not host:
        return None
    if ":" in host:
        host = host.rsplit(":", 1)[0]
    if host.startswith("www."):
        host = host[4:]
    return host or None


def extract_google_maps_lat_lng(html: str) -> tuple[float | None, float | None]:
    """Lat/lng da link google.com/maps (…/@lat,lng) o da URL staticmap Honda."""
    for m in re.finditer(r"/@([-+]?\d+\.\d+),\s*([-+]?\d+\.\d+)", html):
        try:
            lat, lng = float(m.group(1)), float(m.group(2))
        except ValueError:
            continue
        if -90 <= lat <= 90 and -180 <= lng <= 180:
            return lat, lng
    sm = re.search(
        r"maps\.googleapis\.com/maps/api/staticmap[^\"']+markers=[^\"']*%7C(\d+\.\d+),(\d+\.\d+)",
        html,
        re.I,
    )
    if sm:
        try:
            lat, lng = float(sm.group(1)), float(sm.group(2))
            if -90 <= lat <= 90 and -180 <= lng <= 180:
                return lat, lng
        except ValueError:
            pass
    return None, None


def extract_dealer_website_from_fad(html: str) -> str | None:
    """Primo link http(s) nelle ul.contact delle sezioni FAD (fallback)."""
    for m in re.finditer(
        r'<section class="fad-dealer-services-wrapper">(.*?)</section>',
        html,
        re.I | re.DOTALL,
    ):
        sec = m.group(1)
        for um in re.finditer(r'<ul class="contact">(.*?)</ul>', sec, re.I | re.DOTALL):
            block = um.group(1)
            for hm in re.finditer(r'href=["\'](https?://[^"\']+)["\']', block, re.I):
                raw = html_lib.unescape(hm.group(1).strip())
                if _is_dealer_external_website_url(raw):
                    return raw.split("#")[0].rstrip("/")
    return None


def extract_dealer_website(html: str) -> str | None:
    """
    Sito ufficiale: spesso <a href=... itemprop=\"url\"> (fuori da ul.contact, es. Janua).
    Cerca in #dealer-details, poi fallback FAD.
    """
    low = html.lower()
    idx = low.find('id="dealer-details"')
    chunk = html[idx : idx + 250000] if idx >= 0 else html
    for pat in (
        r'<a[^>]+href=["\'](https?://[^"\']+)["\'][^>]*\bitemprop=["\']url["\']',
        r'<a[^>]+itemprop=["\']url["\'][^>]*href=["\'](https?://[^"\']+)["\']',
    ):
        for m in re.finditer(pat, chunk, re.I):
            raw = html_lib.unescape(m.group(1).strip())
            if _is_dealer_external_website_url(raw):
                return raw.split("#")[0].rstrip("/")
    return extract_dealer_website_from_fad(html)


def split_phone_string(raw: str) -> tuple[str | None, str | None, str]:
    """
    Da stringa tipo tel: o testo visibile → (prefisso, resto_solo_cifre, display).
    display = come mostrato (spazi preservati leggeri).
    """
    raw = html_lib.unescape(raw.strip())
    if not raw or "@" in raw:
        return None, None, raw
    # Honda IT: tel:010/8078868 (prefisso/resto con slash)
    if "/" in raw:
        left, _, right = raw.partition("/")
        lp = re.sub(r"\D", "", left)
        rp = re.sub(r"\D", "", right)
        if lp and rp and len(lp + rp) >= 6:
            disp = re.sub(r"\s+", " ", f"{lp} {rp}".strip())
            return lp, rp, disp
    cleaned = re.sub(r"[\s\-]", "", raw)
    if not re.search(r"\d", cleaned):
        return None, None, raw
    digits = re.sub(r"\D", "", cleaned)
    if len(digits) < 6:
        return None, None, raw
    disp = re.sub(r"\s+", " ", raw.replace("\u00a0", " ").strip())
    if " " in disp or "\u00a0" in raw:
        parts = re.split(r"\s+", disp)
        if len(parts) >= 2:
            pref = re.sub(r"\D", "", parts[0])
            rest = re.sub(r"\D", "", "".join(parts[1:]))
            if pref and rest:
                return pref, rest, disp
    return None, digits, disp


def extract_tel(html: str) -> tuple[str | None, str | None, str | None]:
    """Primo href=tel: — prefisso e numero separati dal primo spazio (o / e - normalizzati a spazio)."""
    for m in re.finditer(r'href=["\']tel:([^"\']+)["\']', html, re.I):
        raw = html_lib.unescape(m.group(1).strip())
        norm = re.sub(r"\s+", " ", raw.replace("/", " ").replace("-", " ").strip())
        pref, rest = prefisso_e_numero_da_display(norm)
        if rest is None and norm:
            dig = re.sub(r"\D", "", norm)
            rest = dig if len(dig) >= 6 else None
            pref = None
        if rest:
            return raw, pref, rest
    return None, None, None


def parse_contact_ul_html(contact_inner: str) -> dict[str, Any] | None:
    """Solo campi utili per import: mail + numero già formattato (niente prefisso/tel duplicati)."""
    tb, pref, rest = extract_tel(contact_inner)
    if rest is None:
        vis = extract_telephone_visible(contact_inner)
        if vis:
            pref, rest = prefisso_e_numero_da_display(vis)
            tb = vis
    disp = telefono_display(pref, rest)
    mail = extract_mailto(contact_inner)
    if not disp and not mail:
        return None
    out: dict[str, Any] = {}
    if mail:
        out["mail_siti_ufficiali"] = mail
    if disp:
        out["telefono_display"] = disp
    return out


def extract_honda_fad_vendita_assistenza(html: str) -> dict[str, Any]:
    """
    Legge le sezioni come in pagina (h2 Vendita / Assistenza + ul.contact).
    Stessa struttura di GE MOTORS e altri dealer honda.it.
    """
    vendita: dict[str, Any] | None = None
    assistenza: dict[str, Any] | None = None
    for m in re.finditer(
        r'<section class="fad-dealer-services-wrapper">(.*?)</section>',
        html,
        re.I | re.DOTALL,
    ):
        sec = m.group(1)
        h2m = re.search(r"<h2>\s*([^<]+?)\s*</h2>", sec, re.I)
        if not h2m:
            continue
        label = html_lib.unescape(h2m.group(1).strip().lower())
        cum = re.search(r'<ul class="contact">(.*?)</ul>', sec, re.I | re.DOTALL)
        block = cum.group(1) if cum else ""
        data = parse_contact_ul_html(block)
        if label == "vendita":
            vendita = data
        elif label == "assistenza":
            assistenza = data
    ha_v = vendita is not None
    ha_a = assistenza is not None
    return {
        "vendita": vendita,
        "assistenza": assistenza,
        "ha_sezione_vendita": ha_v,
        "ha_sezione_assistenza": ha_a,
    }


def extract_telephone_visible(html: str) -> str | None:
    """Testo nel link sotto itemprop=telephone (se non è email)."""
    m = re.search(
        r'<span[^>]*itemprop=["\']telephone["\'][^>]*>\s*<a[^>]*>([^<]*)</a>',
        html,
        re.I | re.DOTALL,
    )
    if not m:
        return None
    text = html_lib.unescape(re.sub(r"\s+", " ", m.group(1).strip()))
    if not text or "@" in text:
        return None
    if not re.search(r"\d", text):
        return None
    return text


def split_via_civico(street: str | None) -> tuple[str | None, str | None]:
    """Solo virgola + spazio: 'VIA X, 9-17' → via + civico."""
    if not street:
        return None, None
    s = re.sub(r"\s+", " ", str(street).strip())
    if ", " in s:
        via, civ = s.split(", ", 1)
        return (via.strip() or None), (civ.strip() or None)
    return s or None, None


def prefisso_e_numero_da_display(display: str | None) -> tuple[str | None, str | None]:
    """Un solo spazio separa prefisso dal resto (es. '010 312588')."""
    if not display:
        return None, None
    t = re.sub(r"\s+", " ", str(display).strip())
    if " " not in t:
        return None, t or None
    pref, rest = t.split(" ", 1)
    return (pref.strip() or None), (rest.strip() or None)


_LEGAL_ULTIMA = frozenset({"SRL", "SRLS", "SPA", "SAS", "SNC", "SCARL"})


def strip_fg_nome_commerciale(s: str | None) -> str | None:
    """Per `nome`: toglie ultima parola se SRL/SAS/… (ragione sociale resta intera)."""
    if not s:
        return None
    parts = re.sub(r"\s+", " ", str(s).strip()).split()
    if len(parts) >= 2 and re.sub(r"[^A-Za-z]", "", parts[-1]).upper() in _LEGAL_ULTIMA:
        parts = parts[:-1]
    return " ".join(parts).strip() or None


def title_case_honda_name(s: str | None) -> str | None:
    """
    Honda spesso espone ragione sociale in STAMPATELLO: converti in formato tipo titolo
    (es. "JANUA SERVICE SRL" → "Janua Service Srl") solo se la stringa è prevalentemente maiuscola.
    """
    if not s:
        return None
    t = re.sub(r"\s+", " ", str(s).strip())
    if not t:
        return None
    letters = [c for c in t if c.isalpha()]
    if not letters:
        return t
    upper_ratio = sum(1 for c in letters if c.isupper()) / len(letters)
    if upper_ratio < 0.55:
        return t
    return string.capwords(t.lower())


def nome_breve_da_h1(h1: str | None) -> str | None:
    """
    Nome/ragione sociale dalla H1 Honda: tutto ciò che precede il trattino e lo spazio
    (es. "FOO SRL - CONCESSIONARIA UFFICIALE" → "FOO SRL"). Niente regex su forme
    giuridiche (evita errori su ditte individuali e casi particolari).
    """
    if not h1:
        return None
    s = re.sub(r"\s+", " ", h1.strip())
    for sep in (" - ", " – "):  # trattino, en dash
        if sep in s:
            s = s.split(sep, 1)[0].strip()
            break
    s = re.sub(r"\s+", " ", s).strip()
    return s or None


def nome_e_ragione_da_base_scheda(base: str | None) -> tuple[str | None, str | None]:
    """
    Ditte individuali Honda: spesso "INSEGNA … DI COGNOME NOME".
    nome = solo la parte prima del primo " DI " (con spazi); ragione_sociale = intero testo base.
    Se non c'è " DI ", nome e ragione coincidono (es. Janua Service Srl).
    """
    if not base:
        return None, None
    b = re.sub(r"\s+", " ", str(base).strip())
    m = re.search(r"(?i)\s+DI\s+", b)
    if m:
        nome_raw = b[: m.start()].strip()
        ragione_raw = b
    else:
        nome_raw = b
        ragione_raw = b
    return (nome_raw or None), (ragione_raw or None)


def titolo_ragione_con_di_minuscolo(s: str | None) -> str | None:
    """Title case come Honda + ' Di ' → ' di ' (uso tipografico in ragione sociale)."""
    t = title_case_honda_name(s) or s
    if not t:
        return None
    return t.replace(" Di ", " di ")


def telefono_display(pref: str | None, rest: str | None) -> str | None:
    if pref and rest:
        return f"{pref} {rest}"
    if rest:
        return rest
    return None


def body_hints_officina(html_upper: str) -> bool:
    if "OFFICINA AUTORIZZATA" in html_upper:
        return True
    if "CENTRO ASSISTENZA AUTORIZZATO" in html_upper:
        return True
    return False


def map_tipo_motolead(og_title: str, dealer_type: str | None, html_upper: str) -> str:
    blob = " ".join(
        filter(
            None,
            [
                (og_title or "").upper(),
                (dealer_type or "").upper(),
            ],
        )
    )
    if (
        "CONCESSIONARIA UFFICIALE" in blob
        or "CONCESSIONARIO UFFICIALE" in blob
        or "CONCESSIONARIO PRINCIPALE" in blob
    ):
        return "ufficiale"
    if "RIVENDITORE SELEZIONATO" in blob:
        return "selezionato"
    dt = (dealer_type or "").lower()
    if "officina" in dt or "assistenza" in dt:
        return "officina_autorizzata"
    if body_hints_officina(html_upper):
        return "officina_autorizzata"
    if "CENTRO ASSISTENZA" in blob:
        return "officina_autorizzata"
    return "selezionato"


def parse_dealer_page(
    html: str,
    url: str,
    sigla_to_regione: dict[str, str],
) -> dict[str, Any]:
    html_u = html.upper()
    og = meta_og_title(html) or ""
    locality = itemprop_content(html, "addressLocality")
    region_sigla = itemprop_content(html, "addressRegion")
    cap = itemprop_content(html, "postalCode")
    street = itemprop_content(html, "streetAddress")
    via, civico = split_via_civico(street)
    dealer_lbl = dealer_type_label(html)
    provincia_sigla = None
    if region_sigla and re.match(r"^[A-Za-z]{2}$", region_sigla.strip()):
        provincia_sigla = region_sigla.strip().upper()
    regione = sigla_to_regione.get(provincia_sigla, None) if provincia_sigla else None

    h1_m = re.search(r"<h1>([^<]+)</h1>", html, re.I)
    nome_h1 = html_lib.unescape(h1_m.group(1).strip()) if h1_m else None
    nome_breve = nome_breve_da_h1(nome_h1)

    fad = extract_honda_fad_vendita_assistenza(html)
    v_blk = fad.get("vendita") or {}
    a_blk = fad.get("assistenza") or {}

    def _pick_tel_from_block(b: dict[str, Any]) -> tuple[str | None, str | None, str | None]:
        if b.get("telefono"):
            return b.get("telefono_tel_body"), b.get("prefisso_telefono"), b.get("telefono")
        disp = (b.get("telefono_display") or "").strip()
        if disp:
            p, r = prefisso_e_numero_da_display(disp)
            if r:
                return disp, p, r
        return None, None, None

    _tel_href, prefisso, tel_rest = _pick_tel_from_block(v_blk)
    if tel_rest is None:
        _tel_href, prefisso, tel_rest = _pick_tel_from_block(a_blk)
    if tel_rest is None:
        _tel_href, prefisso, tel_rest = extract_tel(html)
    if tel_rest is None:
        vis = extract_telephone_visible(html)
        if vis:
            prefisso, tel_rest = prefisso_e_numero_da_display(vis)
            _tel_href = vis

    tel_disp = telefono_display(prefisso, tel_rest)
    pref_json, tel_json = prefisso_e_numero_da_display(tel_disp)

    mail = (
        (v_blk.get("mail_siti_ufficiali") if v_blk else None)
        or (a_blk.get("mail_siti_ufficiali") if a_blk else None)
        or extract_mailto(html)
    )

    tipo_ml = map_tipo_motolead(og, dealer_lbl, html_u)

    maps_lat, maps_lng = extract_google_maps_lat_lng(html)
    sito_web = dominio_solo_da_url(extract_dealer_website(html))

    fad_min = {
        "ha_sezione_vendita": fad["ha_sezione_vendita"],
        "ha_sezione_assistenza": fad["ha_sezione_assistenza"],
    }

    testo_base = nome_breve or nome_h1
    nome_raw, ragione_raw = nome_e_ragione_da_base_scheda(testo_base)
    nome_per_titolo = strip_fg_nome_commerciale(nome_raw) or nome_raw
    nome_display = title_case_honda_name(nome_per_titolo) or nome_per_titolo
    ragione_display = titolo_ragione_con_di_minuscolo(ragione_raw) or ragione_raw
    via_display = title_case_honda_name(via) or via
    comune_display = title_case_honda_name(locality) or locality
    # Sigla provincia sempre maiuscola (es. FI, GE), come da microdata / uso italiano.
    provincia_out = provincia_sigla

    motolead: dict[str, Any] = {
        "nome": nome_display,
        "ragione_sociale_scheda": ragione_display,
        "comune": comune_display,
        "provincia": provincia_out,
        "regione": regione,
        "cap": cap,
        "via": via_display,
        "numero_civico": civico,
        "tipo_concessionario": tipo_ml,
        "mail_siti_ufficiali": mail,
        "prefisso_telefono": pref_json,
        "telefono": tel_json,
        "fad_vendita_assistenza": fad_min,
        "sito_web": sito_web,
    }
    if maps_lat is not None and maps_lng is not None:
        motolead["maps"] = {"lat": maps_lat, "lng": maps_lng}

    return {"url": url, "marca": "Honda", "motolead": motolead}


def main() -> int:
    ap = argparse.ArgumentParser(description="Scrape Honda IT motorcycle dealers")
    ap.add_argument("--list-url", default=LIST_URL_DEFAULT)
    ap.add_argument(
        "--urls",
        default="",
        help=(
            "URL assoluti o path /motorcycles/dealers/Sxxxxx.html separati da virgola; "
            "se valorizzato, non scarica la lista (solo queste schede)"
        ),
    )
    ap.add_argument("--limit", type=int, default=0, help="0 = tutti")
    ap.add_argument("--delay", type=float, default=0.35, help="secondi tra richieste")
    ap.add_argument("--out", type=Path, default=None, help="JSON file output")
    ap.add_argument(
        "--ts-province",
        type=Path,
        default=TS_PROVINCE,
        help="Path a italianProvinciaToRegione.ts",
    )
    args = ap.parse_args()

    try:
        sigla_to_regione = load_sigla_to_regione(args.ts_province)
    except FileNotFoundError as e:
        print(e, file=sys.stderr)
        return 1

    direct = [u.strip() for u in args.urls.split(",") if u.strip()]
    if direct:
        base = f"{urlparse(args.list_url).scheme}://{urlparse(args.list_url).netloc}"
        urls = []
        for u in direct:
            if u.startswith("http://") or u.startswith("https://"):
                urls.append(u)
            else:
                urls.append(urljoin(base, u.lstrip("/")))
    else:
        try:
            list_html = http_get(args.list_url)
        except urllib.error.URLError as e:
            print(f"Errore lista: {e}", file=sys.stderr)
            return 1

        urls = extract_list_urls(list_html, args.list_url)
        if args.limit and args.limit > 0:
            urls = urls[: args.limit]

    rows: list[dict[str, Any]] = []
    errors: list[dict[str, str]] = []

    for i, u in enumerate(urls):
        try:
            body = http_get(u)
            body = html_lib.unescape(body)
            row = parse_dealer_page(body, u, sigla_to_regione)
            rows.append(row)
        except urllib.error.HTTPError as e:
            errors.append({"url": u, "error": f"HTTP {e.code}"})
        except urllib.error.URLError as e:
            errors.append({"url": u, "error": str(e)})
        if args.delay > 0 and i < len(urls) - 1:
            time.sleep(args.delay)

    payload = {"count": len(rows), "dealers": rows}
    if errors:
        payload["errors"] = errors

    text = json.dumps(payload, ensure_ascii=False, indent=2)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text, encoding="utf-8")
        print(f"Scritto {args.out} ({len(rows)} schede)", file=sys.stderr)
    else:
        print(text)
    if errors:
        print(
            f"Avviso: {len(errors)} schede non scaricate (404/errore); elenco in JSON sotto \"errors\".",
            file=sys.stderr,
        )
    return 0 if rows else 1


if __name__ == "__main__":
    raise SystemExit(main())
