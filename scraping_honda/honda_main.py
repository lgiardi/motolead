"""
Entry point scraping honda.it — default con Tor.

Test senza Tor (sviluppo):
  python honda_main.py --no-tor --slug sh125i

Produzione (dalla cartella scraping_honda, Tor Browser avviato):
  python honda_main.py --slug sh125i
"""

import json
import logging
import os
import sys

if any(x in sys.argv for x in ("--no-tor", "--dev-direct")):
    os.environ["MOTOLEAD_SCRAPING_NO_TOR"] = "1"
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from threading import Lock
from typing import Any, Dict, List, Optional

import pandas as pd

import config
from honda_data_mapper import map_honda_variant_to_export_row
from honda_scraper import HondaItScraper

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
    handlers=[
        logging.FileHandler("scraping_honda_it.log"),
        logging.StreamHandler(sys.stdout),
    ],
)
logger = logging.getLogger(__name__)

# Colonne = campi scheda / cartellino (stesso ordine logico delle sezioni Honda)
CSV_COLUMNS = [
    "marca",
    "modello",
    "anno",
    "allestimento",
    "dotazione_serie",
    "patente_calcolata",
    "prezzo",
    "condizione",
    "cilindrata",
    "potenza_kw",
    "potenza_cv",
    "coppia",
    "emissioni",
    "consumi",
    "alimentazione",
    "altezza_sella",
    "peso_pieno",
    "capacita_serbatoio",
    "altezza_terra",
    "interasse",
    "abs",
    "freno_anteriore",
    "freno_posteriore",
    "pneumatico_anteriore",
    "pneumatico_posteriore",
    "sospensione_posteriore",
    "luci",
    "strumentazione",
    "presa",
    "start_stop",
    "honda_variant_key",
    "link_scheda",
]

data_lock = Lock()


def _slug_only_args(argv: List[str]) -> Optional[str]:
    clean = [a for a in argv if a != "--dump-json"]
    for i, a in enumerate(clean):
        if a == "--slug" and i + 1 < len(clean):
            return clean[i + 1].strip().lower().rstrip("/")
    return None


def scrape_one_slug(
    gamma: str,
    slug: str,
    index: int,
    total: int,
) -> List[Dict[str, Any]]:
    scraper = HondaItScraper()
    mode = "Tor" if config.scraping_uses_tor() else "diretto"
    logger.info(f"[{index}/{total}] Honda slug={slug} [{mode}]")
    variants = scraper.scrape_model_spec_page(gamma, slug)
    rows: List[Dict[str, Any]] = []
    for v in variants:
        rows.append(map_honda_variant_to_export_row(v))
    return rows


def main() -> None:
    range_url = config.HONDA_DEFAULT_RANGE_URL
    gamma = config.HONDA_DEFAULT_GAMMA_SEGMENT
    slug_filter = _slug_only_args(sys.argv)
    skip_cli = {"--dump-json", "--slug", slug_filter or "", "--no-tor", "--dev-direct"}
    args = [a for a in sys.argv[1:] if a not in skip_cli]

    for arg in args:
        if arg.startswith("http"):
            range_url = arg
            gamma = HondaItScraper._gamma_from_range_url(range_url)
            break

    if "--slug" in sys.argv:
        if not slug_filter:
            logger.error("Uso: --slug sh125i")
            sys.exit(1)
        logger.info(f"Modalità singolo slug: {slug_filter} (gamma={gamma})")
        t0 = time.time()
        all_rows = scrape_one_slug(gamma, slug_filter, 1, 1)
    else:
        mode = "Tor" if config.scraping_uses_tor() else "diretto"
        logger.info("Discovery gamma: %s [%s]", range_url, mode)
        scout = HondaItScraper()
        slugs = scout.discover_slugs_from_range_page(range_url)
        if not slugs:
            logger.error("Nessuno slug trovato. Controlla URL gamma o Tor.")
            return
        logger.info(f"Trovati {len(slugs)} modelli: {slugs}")
        t0 = time.time()
        all_rows: List[Dict[str, Any]] = []
        workers = max(1, min(2, config.MAX_WORKERS))

        with ThreadPoolExecutor(max_workers=workers) as ex:
            futs = {
                ex.submit(scrape_one_slug, gamma, s, i, len(slugs)): s
                for i, s in enumerate(slugs, 1)
            }
            for fut in as_completed(futs):
                try:
                    part = fut.result()
                    with data_lock:
                        all_rows.extend(part)
                except Exception as e:
                    logger.error(f"Errore slug {futs[fut]}: {e}", exc_info=True)

    if not all_rows:
        logger.error("Nessuna riga estratta.")
        return

    df = pd.DataFrame(all_rows)
    for c in CSV_COLUMNS:
        if c not in df.columns:
            df[c] = ""
    df = df[CSV_COLUMNS]

    out = "honda_scraped.csv"
    df.to_csv(out, index=False, encoding="utf-8")
    elapsed = time.time() - t0
    logger.info("CSV salvato: %s (%s righe) in %.1f s", out, len(df), elapsed)


if __name__ == "__main__":
    try:
        if "--dump-json" in sys.argv and _slug_only_args(sys.argv):
            sc = HondaItScraper()
            slug = _slug_only_args(sys.argv)
            vars_ = sc.scrape_model_spec_page(
                config.HONDA_DEFAULT_GAMMA_SEGMENT, slug
            )
            sys.stdout.write(json.dumps(vars_, ensure_ascii=False, indent=2))
        elif "--dump-json" in sys.argv:
            logger.error("Serve --slug con --dump-json")
            sys.exit(1)
        else:
            main()
    except KeyboardInterrupt:
        logger.info("Interrotto.")
    except RuntimeError as e:
        logger.error("%s", e)
        sys.exit(1)
