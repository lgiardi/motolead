"""Verifica che Tor sia disponibile prima dello scraping"""
from tor_proxy import TorProxy
import sys
import config

print('=' * 60)
print('VERIFICA TOR PRIMA DELLO SCRAPING')
print('=' * 60)
print()

# Ordine: config, Tor Browser, fallback standalone
ports_to_try = list(dict.fromkeys([config.TOR_SOCKS_PORT, 9150, 9050]))
tp = None

for port in ports_to_try:
    print(f'Verifica porta {port}...')
    tp = TorProxy(socks_port=port)
    if tp.is_tor_available():
        print(f'OK: Tor trovato sulla porta {port}')
        config.TOR_SOCKS_PORT = port
        if port == 9150:
            config.TOR_CONTROL_PORT = 9151
        elif port == 9050:
            config.TOR_CONTROL_PORT = 9051
        break
else:
    tp = None

if tp and tp.is_tor_available():
    print('OK: Tor disponibile')
    
    # Test connessione
    if tp.test_connection():
        print('OK: Connessione Tor funzionante')
        
        # Mostra IP
        ip = tp.get_current_ip()
        if ip:
            print(f'OK: IP corrente tramite Tor: {ip}')
            print()
            print('=' * 60)
            print('OK: SEI ANONIMO - Puoi procedere con lo scraping')
            print('=' * 60)
            sys.exit(0)
        else:
            print('ERR: Impossibile ottenere IP tramite Tor')
            sys.exit(1)
    else:
        print('ERR: Connessione Tor fallita')
        sys.exit(1)
else:
    print('ERR: Tor NON disponibile!')
    print()
    print('Sul PC: avvia Tor Browser oppure tor standalone.')
    print('Su GitHub Codespace / Linux nel repo: bash scraping_honda/start_tor_workspace.sh')
    print('Poi riprova questo script.')
    print()
    sys.exit(1)
