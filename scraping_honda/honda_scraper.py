"""
Scraper honda.it — default con Tor; per test senza Tor: MOTOLEAD_SCRAPING_NO_TOR=1 o --no-tor in honda_main.
"""

import re
import logging
import time
from typing import Any, Dict, List, Optional
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

import config
from tor_proxy import TorProxy, create_tor_session

logger = logging.getLogger(__name__)


class HondaItScraper:
    """Estrae varianti, schede tecniche e immagini (color picker) dalle pagine specifications-and-price."""

    def __init__(self, use_tor: Optional[bool] = None) -> None:
        self.base_url = config.HONDA_IT_BASE_URL.rstrip("/")
        if use_tor is None:
            self.use_tor = config.scraping_uses_tor()
        else:
            self.use_tor = bool(use_tor)
        self.tor_proxy: Optional[TorProxy] = None
        self.request_count = 0

        if not self.use_tor:
            logger.warning(
                "Honda.it: connessione DIRETTA (solo test). In produzione usare Tor."
            )
            self.session = requests.Session()
            self.session.headers.update(config.HEADERS)
            return

        self.tor_proxy = TorProxy(
            socks_port=config.TOR_SOCKS_PORT,
            control_port=config.TOR_CONTROL_PORT,
        )
        if not self.tor_proxy.is_tor_available():
            raise RuntimeError(
                f"Tor non disponibile sulla porta {config.TOR_SOCKS_PORT}. "
                "Avvia Tor Browser (o standalone) oppure usa --no-tor solo per prove."
            )
        self.session = create_tor_session(config.TOR_SOCKS_PORT)
        if not self.session:
            raise RuntimeError("Impossibile creare sessione Tor (SOCKS5).")
        logger.info("Honda.it: sessione tramite Tor.")

        try:
            if self.tor_proxy.test_connection():
                ip = self.tor_proxy.get_current_ip(self.session)
                if ip:
                    logger.info(f"IP corrente tramite Tor: {ip}")
        except Exception:
            pass

        self.session.headers.update(config.HEADERS)

    def fetch_page(self, url: str, retries: int = config.MAX_RETRIES) -> Optional[BeautifulSoup]:
        timeout = config.TOR_TIMEOUT if self.use_tor else config.REQUEST_TIMEOUT
        tag = "[Tor]" if self.use_tor else "[diretto]"
        for attempt in range(retries):
            try:
                logger.info(
                    f"Honda {tag} fetch: {url} ({attempt + 1}/{retries})"
                )
                r = self.session.get(url, timeout=timeout)
                r.raise_for_status()
                self.request_count += 1

                if self.use_tor and self.tor_proxy and config.TOR_ROTATE_EVERY > 0:
                    if self.request_count % config.TOR_ROTATE_EVERY == 0:
                        logger.info("Rotazione circuito Tor…")
                        self.tor_proxy.rotate_circuit()
                        time.sleep(3)

                time.sleep(config.REQUEST_DELAY)
                return BeautifulSoup(r.content, "html.parser")
            except requests.exceptions.RequestException as e:
                logger.warning(f"Errore fetch {url}: {e}")
                if attempt < retries - 1:
                    time.sleep(config.REQUEST_DELAY * (attempt + 1))
                else:
                    logger.error(f"Fallito fetch dopo {retries} tentativi: {url}")
                    return None
        return None

    def abs_url(self, path: str) -> str:
        if not path:
            return ""
        path = path.strip()
        if path.startswith("http://") or path.startswith("https://"):
            return path
        return urljoin(self.base_url + "/", path.lstrip("/"))

    def discover_slugs_from_range_page(self, range_url: str) -> List[str]:
        """Dalla pagina gamma (es. scooter.html) ricava gli slug con stesso segmento gamma dell'URL."""
        soup = self.fetch_page(range_url)
        if not soup:
            return []
        html = str(soup)
        gamma_from_url = self._gamma_from_range_url(range_url)
        if not gamma_from_url:
            return []
        pat = rf"/motorcycles/range/{re.escape(gamma_from_url)}/([a-z0-9-]+)/"
        m = re.findall(pat, html, flags=re.IGNORECASE)
        skip = {
            "overview",
            "accessories",
            "configurator",
            "specifications-and-price",
            "specificationsandprice",
        }
        out: List[str] = []
        for slug in m:
            low = slug.lower()
            if low in skip:
                continue
            out.append(low)
        return sorted(set(out))

    @staticmethod
    def _gamma_from_range_url(range_url: str) -> str:
        parts = range_url.rstrip("/").split("/")
        return parts[-1].replace(".html", "") if parts else ""

    def specifications_url(self, gamma: str, slug: str) -> str:
        return (
            f"{self.base_url}/motorcycles/range/{gamma}/{slug}/"
            "specifications-and-price.html"
        )

    @staticmethod
    def model_display_from_soup(soup: BeautifulSoup) -> str:
        h = soup.select_one(".left-nav-desktop-title h3")
        if h:
            return h.get_text(strip=True)
        return ""

    def extract_color_index(self, soup: BeautifulSoup) -> Dict[str, List[Dict[str, Any]]]:
        by_model: Dict[str, List[Dict[str, Any]]] = {}
        for li in soup.select("li.color-item"):
            dm = li.get("data-model") or ""
            if not dm:
                continue
            img = li.find("img")
            src = (img.get("src") or "").strip() if img else ""
            data_src = (li.get("data-src") or "").strip()
            path = src or data_src
            abs_img = self.abs_url(path) if path else ""
            price_raw = (li.get("data-price") or "").strip()
            alt = (img.get("alt") or "").strip() if img else ""
            dc = (li.get("data-colour") or "").strip()
            entry = {
                "data_model": dm,
                "data_colour": dc,
                "etichetta_alt": alt,
                "prezzo_hint": price_raw,
                "url_immagine": abs_img,
            }
            by_model.setdefault(dm, []).append(entry)
        return by_model

    def parse_compare_blocks(
        self,
        soup: BeautifulSoup,
        page_url: str,
        model_slug: str,
        gamma: str,
        model_display: str,
        color_index: Dict[str, List[Dict[str, Any]]],
    ) -> List[Dict[str, Any]]:
        rows: List[Dict[str, Any]] = []
        for container in soup.select("div.compare-grade-container[id]"):
            vid = (container.get("id") or "").strip()
            if not vid:
                continue
            title_el = container.select_one(".car-title h4")
            allestimento = title_el.get_text(strip=True) if title_el else ""

            sections: Dict[str, Dict[str, str]] = {}
            for inner in container.select(".compare-accordion-inner"):
                btn = inner.select_one("button.accordion-heading-toggle")
                sec_name = btn.get_text(strip=True) if btn else ""
                block: Dict[str, str] = {}
                for item in inner.select("ul li.item"):
                    h5 = item.find("h5")
                    p = item.find("p")
                    if h5 and p:
                        block[h5.get_text(strip=True)] = p.get_text(strip=True)
                if sec_name and block:
                    sections[sec_name] = block

            promo = container.select_one(".promotional-price")
            prezzo_scheda = promo.get_text(strip=True) if promo else ""

            colors = color_index.get(vid, [])
            gallery_urls: List[str] = []
            for c in colors:
                u = c.get("url_immagine") or ""
                if u and u not in gallery_urls:
                    gallery_urls.append(u)

            rows.append(
                {
                    "variant_id": vid,
                    "model_slug": model_slug,
                    "gamma_segment": gamma,
                    "modello_display": model_display,
                    "allestimento": allestimento,
                    "prezzo_scheda_raw": prezzo_scheda,
                    "sections": sections,
                    "color_items": colors,
                    "immagini_gallery": gallery_urls,
                    "immagine_copertina": gallery_urls[0] if gallery_urls else "",
                    "link": page_url,
                }
            )
        return rows

    def scrape_model_spec_page(
        self, gamma: str, slug: str
    ) -> List[Dict[str, Any]]:
        url = self.specifications_url(gamma, slug)
        soup = self.fetch_page(url)
        if not soup:
            return []
        model_display = self.model_display_from_soup(soup)
        color_index = self.extract_color_index(soup)
        return self.parse_compare_blocks(
            soup, url, slug, gamma, model_display, color_index
        )
