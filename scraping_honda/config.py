"""
Configurazioni per lo scraping di moto.it
"""

import os

# URL base del sito
BASE_URL = "https://www.moto.it"


def scraping_uses_tor() -> bool:
    """
    True = usa Tor (default produzione). False solo se impostato esplicitamente:
    variabile d'ambiente MOTOLEAD_SCRAPING_NO_TOR=1 oppure flag CLI --no-tor (vedi honda_main / main_fast).
    """
    v = os.environ.get("MOTOLEAD_SCRAPING_NO_TOR", "").strip().lower()
    if v in ("1", "true", "yes", "on"):
        return False
    return USE_TOR

# Headers per le richieste HTTP
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7',
    'Accept-Encoding': 'gzip, deflate, br',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
}

# Delay tra le richieste (in secondi) per evitare blocchi
REQUEST_DELAY = 0.5  # Ridotto per velocità (era 2.5)

# Numero di thread paralleli per scraping
MAX_WORKERS = 5  # Numero di richieste parallele

# Numero massimo di tentativi per una richiesta fallita
MAX_RETRIES = 3

# Timeout per le richieste (in secondi)
REQUEST_TIMEOUT = 30

# Policy progetto: True = richieste tramite Tor. Per test/sviluppo vedi scraping_uses_tor() e --no-tor.
USE_TOR = True
# Default: Tor standalone / start_tor_workspace.sh (Codespace). Tor Browser tipicamente 9150/9151 — verifica_tor prova entrambe.
TOR_SOCKS_PORT = 9050
TOR_CONTROL_PORT = 9051
TOR_ROTATE_EVERY = 10  # Ruota circuito ogni N richieste (0 = disabilitato)
TOR_TIMEOUT = 60  # Timeout più lungo per Tor (è più lento)

# Selettori CSS per le pagine (da aggiornare dopo analisi)
SELECTORS = {
    # Pagina listino marca
    'model_links': 'a[href*="/listino/"]',  # Da verificare
    
    # Pagina dettaglio moto
    'tables': 'table',
    'images': 'img',  # Da verificare
}

# Mappatura nomi sezioni tabelle
SECTION_NAMES = {
    'Scheda tecnica': 'scheda_tecnica',
    'Misure': 'misure',
    'Motore': 'motore',
    'Ciclistica': 'ciclistica',
    'Batteria': 'batteria',
}

# Honda Italia (richieste sempre via Tor — vedi USE_TOR)
HONDA_IT_BASE_URL = "https://www.honda.it"
# Pagina gamma default (es. solo scooter); passa altra URL da CLI se serve
HONDA_DEFAULT_RANGE_URL = f"{HONDA_IT_BASE_URL}/motorcycles/range/scooter.html"
# Segmento path dopo /range/ (scooter, adventure, street, ...)
HONDA_DEFAULT_GAMMA_SEGMENT = "scooter"
