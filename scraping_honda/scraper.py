"""
Modulo principale per lo scraping di moto.it
"""

import os
import re
import requests
from bs4 import BeautifulSoup
import time
import logging
from typing import List, Dict, Optional
from urllib.parse import urljoin, urlparse
import config
from tor_proxy import TorProxy, create_tor_session

# Configurazione logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


class MotoItScraper:
    """Scraper per estrarre dati da moto.it"""
    
    def __init__(self, use_tor: Optional[bool] = None):
        """
        Inizializza lo scraper
        
        Args:
            use_tor: Se True/False forza Tor o meno. Se None, usa config.scraping_uses_tor().
        """
        self.base_url = config.BASE_URL
        if use_tor is None:
            self.use_tor = config.scraping_uses_tor()
        else:
            self.use_tor = bool(use_tor)
        self.tor_proxy = None
        self.request_count = 0

        if not self.use_tor:
            logger.warning(
                "Moto.it: connessione DIRETTA (solo test). Per produzione: Tor + niente MOTOLEAD_SCRAPING_NO_TOR / --no-tor."
            )
            self.session = requests.Session()
            self.session.headers.update(config.HEADERS)
            return

        # Configura session SOLO con Tor
        self.tor_proxy = TorProxy(
            socks_port=config.TOR_SOCKS_PORT,
            control_port=config.TOR_CONTROL_PORT
        )

        if not self.tor_proxy.is_tor_available():
            raise RuntimeError(
                f"Tor non disponibile sulla porta {config.TOR_SOCKS_PORT}. "
                f"Avvia Tor Browser e riprova. Lo script si bloccherà senza Tor."
            )

        self.session = create_tor_session(config.TOR_SOCKS_PORT)
        if not self.session:
            raise RuntimeError(
                "Impossibile creare una sessione Tor (SOCKS5). "
                "Verifica che Tor Browser sia avviato e riprova."
            )

        logger.info("Tor abilitato e configurato (solo Tor, nessun fallback).")

        # Test connessione (non bloccante: può fallire per timeout temporanei)
        try:
            if self.tor_proxy.test_connection():
                ip = self.tor_proxy.get_current_ip(self.session)
                if ip:
                    logger.info(f"IP corrente tramite Tor: {ip}")
        except Exception:
            pass
        
        self.session.headers.update(config.HEADERS)
        
    def fetch_page(self, url: str, retries: int = config.MAX_RETRIES) -> Optional[BeautifulSoup]:
        """
        Fetch di una pagina con retry logic
        
        Args:
            url: URL della pagina da scaricare
            retries: Numero massimo di tentativi
            
        Returns:
            BeautifulSoup object o None se fallisce
        """
        # Usa timeout più lungo per Tor
        timeout = config.TOR_TIMEOUT if self.use_tor else config.REQUEST_TIMEOUT
        
        for attempt in range(retries):
            try:
                logger.info(f"Fetching: {url} (tentativo {attempt + 1}/{retries}){' [Tor]' if self.use_tor else ''}")
                response = self.session.get(url, timeout=timeout)
                response.raise_for_status()
                
                # Incrementa contatore richieste per rotazione circuiti
                self.request_count += 1
                
                # Ruota circuito Tor se necessario
                if self.use_tor and self.tor_proxy and config.TOR_ROTATE_EVERY > 0:
                    if self.request_count % config.TOR_ROTATE_EVERY == 0:
                        logger.info(f"Rotazione circuito Tor dopo {self.request_count} richieste...")
                        old_ip = self.tor_proxy.get_current_ip(self.session)
                        if self.tor_proxy.rotate_circuit():
                            # Attendi un po' dopo rotazione per stabilizzazione
                            time.sleep(3)
                            # Verifica nuovo IP
                            new_ip = self.tor_proxy.get_current_ip(self.session)
                            if new_ip:
                                if old_ip and new_ip != old_ip:
                                    logger.info(f"IP cambiato: {old_ip} -> {new_ip}")
                                else:
                                    logger.info(f"Nuovo IP dopo rotazione: {new_ip}")
                        else:
                            logger.warning("Rotazione circuito fallita (stem non installato o porta controllo non disponibile)")
                
                # Rate limiting
                time.sleep(config.REQUEST_DELAY)
                
                return BeautifulSoup(response.content, 'html.parser')
                
            except requests.exceptions.RequestException as e:
                logger.warning(f"Errore nel fetch di {url}: {e}")
                if attempt < retries - 1:
                    time.sleep(config.REQUEST_DELAY * (attempt + 1))
                else:
                    logger.error(f"Impossibile recuperare {url} dopo {retries} tentativi")
                    return None
        
        return None
    
    def extract_table_data(self, soup: BeautifulSoup, section_name: str) -> Dict[str, str]:
        """
        Estrae dati da una tabella HTML
        
        Args:
            soup: BeautifulSoup object della pagina
            section_name: Nome della sezione da cercare (es. "Scheda tecnica", "Misure")
            
        Returns:
            Dizionario con label -> valore
        """
        data = {}
        
        # Cerca il container principale
        # <div class="apanels-pan">
        container = soup.find('div', class_='apanels-pan')
        if not container:
            logger.warning("Container 'apanels-pan' non trovato")
            return data
        
        # Cerca l'h2 con button che contiene il titolo della sezione (struttura sempre uguale)
        section_heading = None
        for h2 in container.find_all('h2'):
            button = h2.find('button', class_='apanels-pan-title')
            if button and section_name.lower() in button.get_text(strip=True).lower():
                section_heading = h2
                break
        
        if section_heading:
            # Trova il button per ottenere il data-target
            button = section_heading.find('button', class_='apanels-pan-title')
            if button:
                data_target = button.get('data-target', '')
                if data_target:
                    # Rimuovi il # dall'inizio se presente
                    panel_id = data_target.lstrip('#')
                    # Trova il div collapse con questo id
                    collapse_div = container.find('div', id=panel_id, class_='collapse')
                    
                    if collapse_div:
                        # Trova il wrapper e la tabella
                        # <div class="apanels-pan-wrapper"><table>
                        wrapper = collapse_div.find('div', class_='apanels-pan-wrapper')
                        if wrapper:
                            table = wrapper.find('table', class_='datagrid')
                        else:
                            table = collapse_div.find('table', class_='datagrid')
                        
                        if table:
                            logger.debug(f"Trovata tabella per '{section_name}', righe: {len(table.find_all('tr'))}")
                            # Estrai dati dalla tabella
                            # Le righe hanno <th> per label e <td> per valore
                            rows = table.find_all('tr')
                            for row in rows:
                                th = row.find('th')
                                td = row.find('td')
                                
                                if th and td:
                                    label = th.get_text(strip=True)
                                    value = td.get_text(strip=True)
                                    # Estrai anche se è "n.d." o vuoto - estrai sempre se c'è una label
                                    if label:
                                        data[label] = value
                            
                            logger.debug(f"Estratti {len(data)} campi da '{section_name}'")
                        else:
                            logger.debug(f"Tabella non trovata nel collapse per '{section_name}'")
                    else:
                        logger.debug(f"Div collapse con id '{panel_id}' non trovato")
                else:
                    # Fallback: cerca il div collapse successivo
                    collapse_div = section_heading.find_next('div', class_='collapse')
                    if collapse_div:
                        wrapper = collapse_div.find('div', class_='apanels-pan-wrapper')
                        if wrapper:
                            table = wrapper.find('table', class_='datagrid')
                        else:
                            table = collapse_div.find('table', class_='datagrid')
                        
                        if table:
                            rows = table.find_all('tr')
                            for row in rows:
                                th = row.find('th')
                                td = row.find('td')
                                if th and td:
                                    label = th.get_text(strip=True)
                                    value = td.get_text(strip=True)
                                    if label and value:
                                        data[label] = value
            else:
                logger.debug(f"Button non trovato in section_heading")
        else:
            logger.debug(f"Titolo '{section_name}' non trovato nel container apanels-pan")
        
        return data
    
    def extract_all_sections(self, soup: BeautifulSoup) -> Dict[str, Dict[str, str]]:
        """
        Estrae tutti i dati da tutte le sezioni della pagina
        
        Returns:
            Dizionario con nome_sezione -> {label: valore}
        """
        sections = {}
        
        for section_name in config.SECTION_NAMES.keys():
            section_data = self.extract_table_data(soup, section_name)
            if section_data:
                sections[config.SECTION_NAMES[section_name]] = section_data
                logger.debug(f"Estratti {len(section_data)} campi dalla sezione {section_name}")
        
        return sections
    
    def extract_images(self, soup: BeautifulSoup) -> List[str]:
        """
        Estrae URL delle immagini dalla gallery.

        Nuovo metodo (HD): cerca la gallery ad alta definizione presente in cima alla pagina
        (es. `a.plist-pagehead-gallery-link.app-gallery-opener` + `section.carousel[aria-label="Gallery"]`).
        La prima immagine estratta è la cover.

        Fallback: vecchia gallery nel pannello `#panel-photo`.
        
        Returns:
            Lista di URL immagini
        """
        def _normalize_url(raw: Optional[str]) -> Optional[str]:
            if not raw:
                return None
            raw = raw.strip()
            if not raw:
                return None

            # Ripulisci caratteri finali che a volte restano in regex/HTML
            raw = raw.strip().strip('\'"')
            raw = raw.rstrip(').,;')

            if raw.startswith('//'):
                raw = 'https:' + raw
            elif raw.startswith('/'):
                raw = urljoin(self.base_url, raw)

            if not raw.startswith('http'):
                return None

            return raw

        def _is_valid_image_url(url: str) -> bool:
            url_l = url.lower()

            # Tracker/ads noti
            if any(x in url_l for x in ['scorecardresearch', 'facebook.com/tr', 'seedtag']):
                return False
            if any(x in url_l for x in ['st-placement', 'st-adunit']):
                return False

            parsed = urlparse(url)
            host = (parsed.netloc or '').lower()
            if not host:
                return False

            # Accetta host immagini moto.it (cdn-img.moto.it) e legacy (img.stcrm.it)
            if not (host.endswith('moto.it') or host.endswith('stcrm.it')):
                return False

            path = (parsed.path or '').lower()
            ext = os.path.splitext(path)[1]
            if ext in ['.jpg', '.jpeg', '.png', '.webp', '.gif']:
                return True
            if '/images/' in path:
                return True
            return False

        def _unique_keep_order(urls: List[str]) -> List[str]:
            seen = set()
            out = []
            for u in urls:
                if u in seen:
                    continue
                seen.add(u)
                out.append(u)
            return out
        
        def _upgrade_to_hd(urls: List[str]) -> List[str]:
            """Converte le immagini legacy (img.stcrm.it) nella versione HD su cdn-img.moto.it.

            Moto.it espone le immagini in HD con URL del tipo:
            https://cdn-img.moto.it/images/<id>/1500x/image.jpeg

            Dove <id> è lo stesso presente nei path di img.stcrm.it (/images/<id>/...).
            """
            hd_urls: List[str] = []
            for u in urls:
                if not u:
                    continue
                m = re.search(r'/images/(\d+)/', u)
                if m:
                    img_id = m.group(1)
                    hd_urls.append(f"https://cdn-img.moto.it/images/{img_id}/1500x/image.jpeg")
                else:
                    hd_urls.append(u)
            return _unique_keep_order(hd_urls)

        def _extract_total_from_container(container) -> Optional[int]:
            prog = container.select_one('span.carousel-nav-prog')
            if not prog:
                return None
            text = prog.get_text(' ', strip=True)
            m = re.search(r'(\d+)\s*/\s*(\d+)', text)
            if not m:
                return None
            try:
                return int(m.group(2))
            except ValueError:
                return None

        def _extract_urls_from_container(container) -> List[str]:
            urls: List[str] = []

            # IMG tags
            for img in container.find_all('img'):
                raw = img.get('src') or img.get('data-src') or img.get('data-lazy-src') or img.get('data-original')
                url = _normalize_url(raw)
                if url and _is_valid_image_url(url):
                    urls.append(url)

            # SOURCE srcset (quando la gallery usa <picture>)
            for source in container.find_all('source'):
                srcset = source.get('srcset')
                if not srcset:
                    continue
                for part in srcset.split(','):
                    candidate = part.strip().split(' ')[0]
                    url = _normalize_url(candidate)
                    if url and _is_valid_image_url(url):
                        urls.append(url)

            return _unique_keep_order(urls)

        # 1) Nuova gallery HD in testa pagina
        hd_gallery = soup.select_one('section.carousel[aria-label="Gallery"]')
        if hd_gallery:
            expected_total = _extract_total_from_container(hd_gallery)
            urls = _extract_urls_from_container(hd_gallery)

            # Se la gallery è costruita via JS, le URL potrebbero essere in script/JSON
            if expected_total and len(urls) < expected_total:
                html = str(hd_gallery)
                extra = re.findall(r'https?://cdn-img\.moto\.it/images/[^\s"\'<>]+', html)
                extra = [_normalize_url(u) for u in extra]
                urls = _unique_keep_order(urls + [u for u in extra if u and _is_valid_image_url(u)])

            if urls:
                if expected_total:
                    logger.info(f"Gallery HD: trovate {len(urls)}/{expected_total} immagini")
                else:
                    logger.info(f"Gallery HD: trovate {len(urls)} immagini")
                return _upgrade_to_hd(urls)

        # 2) Fallback: vecchia gallery nel pannello foto
        photo_panel = soup.find('div', id='panel-photo') or soup.find('div', id='panel-photo', class_='collapse')
        if photo_panel:
            expected_total = _extract_total_from_container(photo_panel)
            urls = _extract_urls_from_container(photo_panel)
            if urls:
                if expected_total:
                    logger.info(f"Gallery pannello: trovate {len(urls)}/{expected_total} immagini")
                else:
                    logger.info(f"Gallery pannello: trovate {len(urls)} immagini")
                return _upgrade_to_hd(urls)

        # 3) Ultimo fallback: estrazione regex dall'HTML (quando la gallery è generata dinamicamente)
        html_all = str(soup)
        candidates = re.findall(r'https?://(?:cdn-img\.moto\.it|img\.stcrm\.it)/images/[^\s"\'<>]+', html_all)
        urls = []
        for c in candidates:
            url = _normalize_url(c)
            if url and _is_valid_image_url(url):
                urls.append(url)

        urls = _unique_keep_order(urls)
        if urls:
            logger.info(f"Gallery (fallback regex): trovate {len(urls)} immagini")
        return _upgrade_to_hd(urls)
    
    def extract_moto_data(self, url: str) -> Optional[Dict]:
        """
        Estrae tutti i dati di una moto da una pagina dettaglio
        
        Args:
            url: URL della pagina dettaglio
            
        Returns:
            Dizionario con tutti i dati estratti o None se fallisce
        """
        soup = self.fetch_page(url)
        if not soup:
            return None
        
        # Estrai tutte le sezioni
        sections = self.extract_all_sections(soup)
        
        # Estrai immagini
        images = self.extract_images(soup)
        
        # Aggiungi URL della pagina
        result = {
            'sections': sections,
            'images': images,
            'url': url
        }
        
        logger.info(f"Estratti dati da {url}: {len(sections)} sezioni, {len(images)} immagini")
        
        return result
    
    def extract_model_links_from_brand_page(self, brand_url: str) -> List[str]:
        """
        Estrae link ai modelli dalla pagina listino di una marca
        Cerca PRIMA i link completi (con ID) alle versioni specifiche
        
        Args:
            brand_url: URL della pagina listino marca (es. /listino/honda)
            
        Returns:
            Lista di URL delle pagine modello o versioni complete
        """
        soup = self.fetch_page(brand_url)
        if not soup:
            return []
        
        model_links = []
        seen_urls = set()
        
        # Estrai marca dall'URL
        url_parts = brand_url.rstrip('/').split('/')
        brand = url_parts[-1] if url_parts else ''
        
        # Cerca solo dentro <div class="col-lg-9">
        main_container = soup.find('div', class_='col-lg-9')
        if not main_container:
            logger.warning("Container col-lg-9 non trovato")
            return []
        
        # Cerca tutti i link dentro col-lg-9
        all_links = main_container.find_all('a', href=True)
        complete_links = []
        generic_links = []
        
        for link in all_links:
            href = link.get('href', '')
            if '/listino/' in href and brand in href:
                full_url = urljoin(self.base_url, href)
                # Conta parti del path (dopo listino)
                url_parts = full_url.rstrip('/').split('/')
                try:
                    listino_idx = [i for i, p in enumerate(url_parts) if p == 'listino'][0]
                    path_parts = url_parts[listino_idx:]
                except:
                    path_parts = []
                
                # Link completo con 5 parti: listino/marca/modello/allestimento/id
                if len(path_parts) >= 5:
                    if full_url not in seen_urls:
                        seen_urls.add(full_url)
                        complete_links.append(full_url)
                # Link generico (3-4 parti): listino/marca/modello
                elif len(path_parts) >= 3 and len(path_parts) < 5:
                    if full_url not in seen_urls:
                        seen_urls.add(full_url)
                        generic_links.append(full_url)
        
        logger.info(f"Trovati {len(complete_links)} link completi (1 versione) dalla pagina marca")
        model_links.extend(complete_links)
        
        logger.info(f"Trovati {len(generic_links)} link generici (più versioni) da espandere")
        
        # Espandi link generici per trovare versioni
        for generic_link in generic_links:
            version_links = self.extract_version_links_from_model_page(generic_link)
            for vlink in version_links:
                if vlink not in seen_urls:
                    seen_urls.add(vlink)
                    model_links.append(vlink)
            if version_links:
                logger.info(f"Da {generic_link}: {len(version_links)} versioni trovate")
        
        # PRIORITÀ 3: Fallback - cerca tutti i link /listino/{marca}/
        if not model_links:
            logger.warning("Container plist-grid non trovato, uso metodo fallback")
            for link in all_links:
                href = link.get('href', '')
                if '/listino/' in href and brand in href:
                    full_url = urljoin(self.base_url, href)
                    if full_url not in seen_urls:
                        seen_urls.add(full_url)
                        parts = href.strip('/').split('/')
                        if len(parts) >= 3 and parts[0] == 'listino' and parts[1] == brand:
                            model_links.append(full_url)
        
        logger.info(f"Trovati {len(model_links)} link modelli/versioni da {brand_url}")
        
        return model_links
    
    def extract_version_links_from_model_page(self, model_url: str) -> List[str]:
        """
        Estrae link alle versioni/allestimenti da una pagina modello
        Usa la stessa logica di extract_model_links_from_brand_page
        Cerca SOLO dentro il container col-lg-9 per evitare link duplicati/non visibili
        
        Args:
            model_url: URL della pagina modello
            
        Returns:
            Lista di URL delle pagine dettaglio versioni (link completi con ID)
        """
        soup = self.fetch_page(model_url)
        if not soup:
            return []
        
        version_links = []
        seen_urls = set()
        
        # Estrai marca dall'URL per filtrare i link corretti
        # Pattern URL: https://www.moto.it/listino/{marca}/{modello}
        url_parts = [p for p in model_url.rstrip('/').split('/') if p]
        brand = ''
        
        # Cerca la posizione di 'listino' nell'URL
        try:
            listino_idx = url_parts.index('listino')
            if listino_idx + 1 < len(url_parts):
                brand = url_parts[listino_idx + 1]
        except ValueError:
            # Se non trova 'listino', prova a estrarre dalla struttura standard
            if len(url_parts) >= 2:
                # Assumendo formato: ['www.moto.it', 'listino', 'honda', 'modello']
                for i, part in enumerate(url_parts):
                    if part == 'listino' and i + 1 < len(url_parts):
                        brand = url_parts[i + 1]
                        break
        
        # IMPORTANTE: Cerca solo dentro col-lg-9, come extract_model_links_from_brand_page
        main_container = soup.find('div', class_='col-lg-9')
        if not main_container:
            logger.warning("Container col-lg-9 non trovato nella pagina modello")
            return []
        
        # Cerca tutti i link dentro col-lg-9
        all_links = main_container.find_all('a', href=True)
        complete_links = []
        
        for link in all_links:
            href = link.get('href', '')
            if '/listino/' in href and brand in href:
                full_url = urljoin(self.base_url, href)
                # Conta parti del path (dopo listino)
                url_parts = full_url.rstrip('/').split('/')
                try:
                    listino_idx = [i for i, p in enumerate(url_parts) if p == 'listino'][0]
                    path_parts = url_parts[listino_idx:]
                except:
                    path_parts = []
                
                # Link completo con 5 parti: listino/marca/modello/allestimento/id
                if len(path_parts) >= 5:
                    if full_url not in seen_urls:
                        seen_urls.add(full_url)
                        complete_links.append(full_url)
        
        logger.debug(f"Trovati {len(complete_links)} link completi (con ID) dalla pagina modello")
        version_links.extend(complete_links)
        
        # Rimuovi duplicati
        unique_links = list(dict.fromkeys(version_links))
        logger.info(f"Trovati {len(unique_links)} link versioni da {model_url}")
        
        return unique_links
    
    def discover_all_moto_urls(self, brand_url: str) -> List[str]:
        """
        Scopre tutti gli URL delle pagine dettaglio moto partendo da una pagina marca
        
        Args:
            brand_url: URL della pagina listino marca
            
        Returns:
            Lista completa di URL pagine dettaglio
        """
        all_urls = []
        seen_urls = set()
        
        # Step 1: Estrai link modelli dalla pagina marca
        model_links = self.extract_model_links_from_brand_page(brand_url)
        logger.info(f"Trovati {len(model_links)} link iniziali dalla pagina marca")
        
        # Step 2: Per ogni link, verifica se è già una pagina dettaglio completa
        # o se è una pagina modello che contiene versioni
        for link in model_links:
            if link in seen_urls:
                continue
            seen_urls.add(link)
            
            # Verifica se è già una pagina dettaglio completa (5 parti nel path)
            # Conta solo le parti del path dopo 'listino'
            url_parts = link.rstrip('/').split('/')
            path_parts = []
            
            # Trova l'indice di 'listino' e conta da lì
            if link.startswith('http'):
                try:
                    listino_idx = -1
                    for i, part in enumerate(url_parts):
                        if part == 'listino':
                            listino_idx = i
                            break
                    if listino_idx >= 0:
                        # Path parte da 'listino': listino/marca/modello/allestimento/id = 5 parti
                        path_parts = url_parts[listino_idx:]
                except:
                    pass
            else:
                # URL relativo, già parte da /listino
                path_parts = [p for p in url_parts if p]
            
            # Link completo ha 5 parti nel path: listino/marca/modello/allestimento/id
            if len(path_parts) >= 5:
                # È già una pagina dettaglio completa
                all_urls.append(link)
                logger.debug(f"Link completo trovato: {link}")
            else:
                # Potrebbe essere una pagina modello, verifica se contiene già i dati
                # Prima controlla se la pagina stessa ha il container apanels-pan
                soup = self.fetch_page(link)
                if soup and soup.find('div', class_='apanels-pan'):
                    # La pagina modello contiene già i dati, usala direttamente
                    all_urls.append(link)
                    logger.info(f"Pagina modello con dati trovata: {link}")
                else:
                    # Cerca versioni specifiche nella pagina modello
                    version_links = self.extract_version_links_from_model_page(link)
                    if version_links:
                        for vlink in version_links:
                            if vlink not in seen_urls:
                                seen_urls.add(vlink)
                                all_urls.append(vlink)
                        logger.info(f"Da {link}: {len(version_links)} versioni trovate")
                    else:
                        # Se non trova versioni, NON aggiungere il link generico
                        # Solo i link con dati completi devono essere processati
                        logger.warning(f"Nessuna versione trovata per {link}, link generico saltato")
        
        # Rimuovi duplicati finali (già gestito con seen_urls, ma per sicurezza)
        unique_urls = list(dict.fromkeys(all_urls))
        logger.info(f"Totale URL unici trovati: {len(unique_urls)}")
        
        return unique_urls
