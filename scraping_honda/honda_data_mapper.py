"""
CSV = campi della scheda tecnica / cartellino estratti dalla pagina Honda (sezioni italiane).
"""

import json
import re
from typing import Any, Dict, Tuple

from data_mapper import parse_price, parse_torque


def _parse_potenza_cv_kw(testo: str) -> Tuple[str, str]:
    if not testo or not str(testo).strip():
        return "", ""
    t = str(testo).strip()
    cv_m = re.search(r"([\d,\.]+)\s*CV", t, re.IGNORECASE)
    kw_m = re.search(r"\(\s*([\d,\.]+)\s*kW\s*\)", t, re.IGNORECASE)
    if not kw_m:
        kw_m = re.search(r"([\d,\.]+)\s*kW", t, re.IGNORECASE)
    cv = cv_m.group(1).replace(",", ".") if cv_m else ""
    kw = kw_m.group(1).replace(",", ".") if kw_m else ""
    return (cv.strip(), kw.strip())


def _extract_emissioni(*fonti: str) -> str:
    """Euro da Propulsore Tipo / testo motore."""
    blob = " ".join(f for f in fonti if f).strip()
    if not blob:
        return ""
    blob_u = blob.upper().replace(" ", "")
    if "EURO5+" in blob_u or "EURO5PLUS" in blob_u:
        return "Euro 5+"
    if re.search(r"Euro\s*5\s*\+", blob, re.IGNORECASE):
        return "Euro 5+"
    if re.search(r"Euro\s*6|Euro6", blob, re.IGNORECASE):
        return "Euro 6"
    if re.search(r"Euro\s*5\b|Euro5\b", blob, re.IGNORECASE):
        return "Euro 5"
    if re.search(r"Euro\s*4|Euro4", blob, re.IGNORECASE):
        return "Euro 4"
    if m := re.search(r"Euro\s*([\d]{1,2}\s*\+?)", blob, re.IGNORECASE):
        suf = m.group(1).replace(" ", "")
        return f"Euro {suf}"
    return ""


def _prezzo(row: Dict[str, Any]) -> str:
    raw = (row.get("prezzo_scheda_raw") or "").strip()
    p = parse_price(raw)
    if p:
        return p
    best = ""
    for c in row.get("color_items") or []:
        v = parse_price((c.get("prezzo_hint") or "").strip())
        if not v:
            continue
        if not best:
            best = v
            continue
        try:
            if int(v) < int(best):
                best = v
        except ValueError:
            pass
    return best or ""


def _modello_codice(row: Dict[str, Any]) -> str:
    """Codice modello gamma (es. sh125i da model_slug), non il titolo variante."""
    slug = (row.get("model_slug") or "").strip().lower().rstrip("/")
    if slug:
        return slug
    disp = (row.get("modello_display") or "").strip()
    return re.sub(r"\s+", "", disp).lower() if disp else ""


# Pacchetto ricorrente nel titolo Honda (tolto dall'allestimento → colonna dotazione)
_DOTAZIONE_TOPBOX_PARAMANI = "Smart Top Box, parabrezza e paramani di serie"
_RE_PACK_TOPBOX_SERIE = re.compile(
    r"[,\s]*con\s+Smart\s+Top\s+Box\s*,\s*parabrezza\s+e\s+paramani\s+di\s+serie\s*\.?",
    re.IGNORECASE,
)


def _titolo_e_dotazione_da_h4(allestimento_raw: str) -> Tuple[str, str]:
    """
    Rimuove dal titolo variante la frase «con Smart Top Box, … di serie» e la restituisce
    come dotazione di serie separata.
    """
    s = (allestimento_raw or "").strip()
    if not s:
        return "", ""
    m = _RE_PACK_TOPBOX_SERIE.search(s)
    if not m:
        return s, ""
    titolo = (s[: m.start()] + s[m.end() :]).strip()
    titolo = re.sub(r"\s+", " ", titolo).strip(" ,–—-")
    return titolo, _DOTAZIONE_TOPBOX_PARAMANI


def _anno_da_titolo_variante(allestimento: str) -> str:
    """Anno commerciale se presente nel titolo allestimento (es. … 2026 …)."""
    m = re.search(r"\b(20[12]\d)\b", allestimento or "")
    return m.group(1) if m else ""


def _patente(kw_str: str) -> str:
    if not kw_str:
        return ""
    try:
        kw = float(str(kw_str).replace(",", "."))
    except ValueError:
        return ""
    if kw < 11:
        return "A1 / B (perché < 11kW)"
    if kw <= 35:
        return "A2 — verificare omologazione"
    return "A — verificare"


def _emissioni_display(motore: Dict[str, str], prop: str, pot_raw: str, sec_blob: str) -> str:
    euro = _extract_emissioni(prop, pot_raw, sec_blob)
    co2 = (motore.get("Emissioni CO2 (g/km)") or "").strip()
    if euro and co2:
        return f"{euro}; CO₂ {co2}"
    if euro:
        return euro
    return co2


def _abs_riga(ruote: Dict[str, str]) -> str:
    direct = (ruote.get("Sistema ABS") or "").strip()
    if direct:
        return direct
    fa = (ruote.get("Freno Anteriore") or "").lower()
    fp = (ruote.get("Freno Posteriore") or "").lower()
    if "abs" in fa or "abs" in fp:
        return "Sì (da descrizione freni)"
    return ""


def _coppia_testo(motore: Dict[str, str]) -> str:
    raw = (motore.get("Coppia massima") or "").strip()
    if not raw:
        return ""
    nm = parse_torque(raw)
    if nm:
        return f"{nm.replace('.', ',')} Nm"
    m = re.search(r"([\d,\.]+)\s*Nm", raw, re.I)
    if m:
        return f"{m.group(1)} Nm"
    return raw


def _luci(strum: Dict[str, str]) -> str:
    a = (strum.get("Luce anteriore") or "").strip()
    p = (strum.get("Luce posteriore") or "").strip()
    if a and p and "LED" in a.upper() and "LED" in p.upper():
        return "Full LED"
    if a or p:
        return f"{a or '—'} / {p or '—'}"
    return ""


def _presa(strum: Dict[str, str]) -> str:
    for key in ("Presa 12V", "Presa USB", "Presa"):
        v = (strum.get(key) or "").strip()
        if v:
            return v
    return ""


def _start_stop(extra: Dict[str, str]) -> str:
    for k, v in extra.items():
        if "start" in k.lower() and "stop" in k.lower():
            return v.strip()
    v = (extra.get("Caratteristiche aggiuntive") or "").strip()
    return v if v else ""


def map_honda_variant_to_export_row(row: Dict[str, Any]) -> Dict[str, Any]:
    sec = row.get("sections") or {}
    motore = sec.get("Motore") or {}
    ruote = sec.get("Ruote") or {}
    dim = sec.get("Dimensioni e peso") or {}
    strum = sec.get("Strumentazione e impianto elettrico") or {}
    extra = sec.get("Caratteristiche addizionali") or {}

    allest_raw = (row.get("allestimento") or "").strip()
    allest, dotazione_serie = _titolo_e_dotazione_da_h4(allest_raw)

    pot_raw = motore.get("Potenza massima", "") or ""
    pot_cv, pot_kw = _parse_potenza_cv_kw(pot_raw)
    prop = motore.get("Propulsore Tipo", "") or ""
    sec_blob = json.dumps(sec, ensure_ascii=False)

    cil = (motore.get("Cilindrata") or "").strip()

    consumi = (dim.get("Consumi") or motore.get("Consumo medio VMTC") or "").strip()

    return {
        # Identità e vendita
        "marca": "Honda",
        "modello": _modello_codice(row),
        "anno": _anno_da_titolo_variante(allest),
        "allestimento": allest,
        "dotazione_serie": dotazione_serie,
        "patente_calcolata": _patente(pot_kw),
        "prezzo": _prezzo(row),
        "condizione": "nuovo",
        # Motore e prestazioni
        "cilindrata": cil,
        "potenza_kw": pot_kw.replace(".", ",") if pot_kw else "",
        "potenza_cv": pot_cv,
        "coppia": _coppia_testo(motore),
        "emissioni": _emissioni_display(motore, prop, pot_raw, sec_blob),
        "consumi": consumi,
        "alimentazione": (motore.get("Alimentazione") or "").strip(),
        # Ergonomia e peso
        "altezza_sella": (dim.get("Altezza della sella") or "").strip(),
        "peso_pieno": (dim.get("Peso con il pieno") or "").strip(),
        "capacita_serbatoio": (dim.get("Capacità serbatoio carburante") or "").strip(),
        "altezza_terra": (dim.get("Altezza da terra") or "").strip(),
        "interasse": (dim.get("Interasse") or "").strip(),
        # Ciclistica
        "abs": _abs_riga(ruote),
        "freno_anteriore": (ruote.get("Freno Anteriore") or "").strip(),
        "freno_posteriore": (ruote.get("Freno Posteriore") or "").strip(),
        "pneumatico_anteriore": (
            ruote.get("Pneumatico Anteriore") or ruote.get("Ruota Anteriore") or ""
        ).strip(),
        "pneumatico_posteriore": (
            ruote.get("Pneumatico Posteriore") or ruote.get("Ruota Posteriore") or ""
        ).strip(),
        "sospensione_posteriore": (ruote.get("Sospensione Posteriore") or "").strip(),
        # Dotazione
        "luci": _luci(strum),
        "strumentazione": (strum.get("Strumentazione") or "").strip(),
        "presa": _presa(strum),
        "start_stop": _start_stop(extra),
        # Riferimenti (stessa fonte pagina)
        "honda_variant_key": row.get("variant_id") or "",
        "link_scheda": row.get("link") or "",
    }


def map_honda_variant_to_csv_row(row: Dict[str, Any]) -> Dict[str, Any]:
    return map_honda_variant_to_export_row(row)
