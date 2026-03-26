"""
Script principale ottimizzato per scraping veloce con threading
"""

import os
import sys

if any(x in sys.argv for x in ("--no-tor", "--dev-direct")):
    os.environ["MOTOLEAD_SCRAPING_NO_TOR"] = "1"

import pandas as pd
import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from threading import Lock
import time
import config
from scraper import MotoItScraper
from data_mapper import map_sections_to_csv_fields

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('scraping.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

# Lock per thread-safe operations
data_lock = Lock()
progress_lock = Lock()

def scrape_single_moto(url: str, scraper: MotoItScraper, index: int, total: int) -> dict:
    """
    Scraping di una singola moto (usato in thread pool)
    
    Returns:
        Dizionario con dati CSV o None se fallisce
    """
    try:
        with progress_lock:
            logger.info(f"[{index}/{total}] Scraping: {url}")
        
        # Estrai dati dalla pagina
        moto_data = scraper.extract_moto_data(url)
        
        if not moto_data:
            logger.warning(f"[{index}/{total}] Impossibile estrarre dati da {url}")
            return None
        
        # Mappa ai campi CSV
        try:
            csv_row = map_sections_to_csv_fields(
                moto_data['sections'],
                moto_data['images'],
                moto_data['url']
            )
            
            with progress_lock:
                logger.info(f"[{index}/{total}] ✓ Dati estratti con successo")
            
            return csv_row
        except Exception as e:
            logger.error(f"[{index}/{total}] Errore nel mapping dati da {url}: {e}")
            return None
            
    except Exception as e:
        logger.error(f"[{index}/{total}] Errore durante scraping: {e}")
        return None


def main():
    """Funzione principale"""
    
    # URL listino marca (default: Honda)
    brand_url = "https://www.moto.it/listino/honda"
    use_tor_override = None
    if len(sys.argv) > 1:
        for arg in sys.argv[1:]:
            if arg in ("--tor", "-t"):
                use_tor_override = True
            elif arg in ("--no-tor", "--dev-direct"):
                continue
            elif not arg.startswith("-"):
                brand_url = arg

    start_time = time.time()
    logger.info(f"Avvio scraping VELOCE da: {brand_url}")
    if config.scraping_uses_tor() and use_tor_override is not False:
        logger.info("Modalità: Tor (proxy SOCKS, vedi config.TOR_SOCKS_PORT)")
    else:
        logger.warning("Modalità: connessione DIRETTA (solo test / --no-tor)")

    scraper = MotoItScraper(use_tor=use_tor_override)
    
    # Fase 1: Discovery - trova tutti gli URL delle pagine dettaglio
    logger.info("=== FASE 1: Discovery pagine moto ===")
    moto_urls = scraper.discover_all_moto_urls(brand_url)
    
    if not moto_urls:
        logger.error("Nessun URL trovato. Verifica la struttura del sito.")
        return
    
    logger.info(f"Trovati {len(moto_urls)} URL da scrapeare")
    
    # Fase 2: Estrazione dati con threading
    logger.info(f"=== FASE 2: Estrazione dati (con {config.MAX_WORKERS} thread paralleli) ===")
    all_moto_data = []
    
    # Usa ThreadPoolExecutor per richieste parallele
    with ThreadPoolExecutor(max_workers=config.MAX_WORKERS) as executor:
        # Crea un scraper per ogni thread (per evitare conflitti)
        scrapers = [MotoItScraper(use_tor=use_tor_override) for _ in range(config.MAX_WORKERS)]
        
        # Sottometti tutti i task
        future_to_url = {}
        for i, url in enumerate(moto_urls, 1):
            scraper_index = (i - 1) % config.MAX_WORKERS
            future = executor.submit(scrape_single_moto, url, scrapers[scraper_index], i, len(moto_urls))
            future_to_url[future] = url
        
        # Raccogli risultati man mano che completano
        completed = 0
        for future in as_completed(future_to_url):
            completed += 1
            result = future.result()
            if result:
                with data_lock:
                    all_moto_data.append(result)
            
            # Progress update ogni 10 completamenti
            if completed % 10 == 0 or completed == len(moto_urls):
                logger.info(f"Progress: {completed}/{len(moto_urls)} completati ({len(all_moto_data)} con successo)")
    
    if not all_moto_data:
        logger.error("Nessun dato estratto. Verifica il codice di scraping.")
        return
    
    # Fase 3: Generazione CSV
    logger.info("=== FASE 3: Generazione CSV ===")
    
    # Crea DataFrame con tutte le colonne del CSV modello
    df = pd.DataFrame(all_moto_data)
    
    # Ordina le colonne secondo l'ordine del CSV modello
    csv_columns = [
        'id', 'marca', 'modello', 'allestimento', 'categoria', 'cilindrata', 'prezzo',
        'potenza', 'peso_a_secco', 'peso_in_ordine_di_marcia', 'alimentazione',
        'trasmissione', 'frizione', 'rapporti', 'lunghezza', 'larghezza', 'altezza',
        'altezza_minima_da_terra', 'altezza_sella_da_terra_min', 'altezza_sella_da_terra_max',
        'interasse', 'freno_anteriore', 'freno_posteriore', 'abs', 'ruota_anteriore',
        'ruota_posteriore', 'tipo_ruote', 'capacita_serbatoio_carburante',
        'capacita_riserva_carburante', 'consumo_medio_vmtc', 'colore', 'colori',
        'anno_inizio_produzione', 'anno_fine_produzione', 'garanzia', 'optional',
        'immagine_copertina', 'immagini_gallery', 'link', 'alesaggio', 'corsa',
        'cilindri', 'configurazione_cilindri', 'disposizione_cilindri',
        'inclinazione_cilindri', 'inclinazione_cilindri_av', 'raffreddamento',
        'is_disponibile', 'is_promozione'
    ]
    
    # Assicurati che tutte le colonne siano presenti
    for col in csv_columns:
        if col not in df.columns:
            df[col] = ''
    
    # Riordina colonne
    df = df[csv_columns]
    
    # Salva CSV
    output_file = 'moto_scraped_fast.csv'
    df.to_csv(output_file, index=False, encoding='utf-8')
    
    elapsed_time = time.time() - start_time
    logger.info(f"✓ CSV salvato in {output_file}")
    logger.info(f"Totale moto scrapeate: {len(df)}")
    logger.info(f"Tempo totale: {elapsed_time:.2f} secondi ({elapsed_time/60:.2f} minuti)")
    logger.info(f"Velocità media: {len(df)/elapsed_time:.2f} moto/secondo")
    
    # Statistiche
    logger.info("\n=== Statistiche ===")
    logger.info(f"Modelli unici: {df['modello'].nunique()}")
    logger.info(f"Marche: {df['marca'].unique().tolist()}")


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        logger.info("\nScraping interrotto dall'utente")
    except Exception as e:
        logger.error(f"Errore fatale: {e}", exc_info=True)
