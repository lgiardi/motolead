"""
Modulo per gestire connessioni Tor e proxy SOCKS5
"""

import socket
import logging
from typing import Optional, Dict
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.connection import create_connection

logger = logging.getLogger(__name__)


class TorProxy:
    """Gestisce connessioni Tor e rotazione circuiti"""
    
    def __init__(self, socks_port: int = 9050, control_port: int = 9051):
        """
        Inizializza Tor proxy
        
        Args:
            socks_port: Porta SOCKS5 di Tor (default 9050 per Tor standalone, 9150 per Tor Browser)
            control_port: Porta controllo Tor (default 9051)
        """
        self.socks_port = socks_port
        self.control_port = control_port
        self.control_connection = None
        self._is_available = None
        
    def is_tor_available(self) -> bool:
        """
        Verifica se Tor è disponibile sulla porta specificata
        
        Returns:
            True se Tor è disponibile, False altrimenti
        """
        if self._is_available is not None:
            return self._is_available
            
        try:
            # Prova a connettersi alla porta SOCKS5
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(2)
            result = sock.connect_ex(('127.0.0.1', self.socks_port))
            sock.close()
            
            self._is_available = (result == 0)
            
            if self._is_available:
                logger.info(f"Tor disponibile sulla porta {self.socks_port}")
            else:
                logger.warning(f"Tor non disponibile sulla porta {self.socks_port}")
                
            return self._is_available
        except Exception as e:
            logger.warning(f"Errore verificando Tor: {e}")
            self._is_available = False
            return False
    
    def get_proxy_config(self) -> Optional[Dict[str, str]]:
        """
        Restituisce configurazione proxy per requests
        
        Returns:
            Dizionario con configurazione proxy o None se Tor non disponibile
        """
        if not self.is_tor_available():
            return None
            
        return {
            'http': f'socks5h://127.0.0.1:{self.socks_port}',
            'https': f'socks5h://127.0.0.1:{self.socks_port}'
        }
    
    def get_current_ip(self, session: Optional[requests.Session] = None) -> Optional[str]:
        """
        Ottiene l'IP corrente attraverso Tor
        
        Args:
            session: Session requests opzionale (usa quella con proxy configurato)
            
        Returns:
            IP address come stringa o None se fallisce
        """
        try:
            if session:
                response = session.get('https://api.ipify.org?format=json', timeout=10)
            else:
                proxy_config = self.get_proxy_config()
                if not proxy_config:
                    return None
                response = requests.get('https://api.ipify.org?format=json', 
                                      proxies=proxy_config, timeout=10)
            
            if response.status_code == 200:
                return response.json().get('ip')
        except Exception as e:
            logger.warning(f"Errore ottenendo IP: {e}")
        return None
    
    def rotate_circuit(self) -> bool:
        """
        Ruota il circuito Tor per ottenere un nuovo IP
        
        Returns:
            True se rotazione riuscita, False altrimenti
        """
        try:
            from stem import Signal
            from stem.control import Controller
            
            if not self.is_tor_available():
                logger.warning("Tor non disponibile, impossibile ruotare circuito")
                return False
            
            # Connetti al controller Tor
            # Prova prima sulla porta specificata, poi fallback
            try:
                controller = Controller.from_port(port=self.control_port)
            except Exception as e1:
                # Fallback: prova porta alternativa
                alt_port = 9151 if self.control_port == 9051 else 9051
                try:
                    controller = Controller.from_port(port=alt_port)
                    logger.debug(f"Usata porta controllo alternativa: {alt_port}")
                except Exception as e2:
                    logger.warning(f"Impossibile connettersi alla porta controllo {self.control_port} o {alt_port}")
                    raise e2
            
            # Prova autenticazione (potrebbe non essere necessaria se senza password)
            try:
                controller.authenticate()
            except Exception as e:
                # Se fallisce, prova senza autenticazione (solo localhost)
                logger.debug(f"Autenticazione fallita, provo senza password: {e}")
                # Per Tor Browser senza password, potrebbe funzionare comunque
                # Se non funziona, l'errore verrà sollevato al signal
                pass
            
            # Richiedi nuovo circuito
            controller.signal(Signal.NEWNYM)
            controller.close()
            
            logger.info("Circuito Tor ruotato con successo")
            return True
            
        except ImportError:
            logger.warning("Stem non installato, rotazione circuiti non disponibile. Installa con: pip install stem")
            return False
        except Exception as e:
            logger.warning(f"Errore ruotando circuito Tor: {e}")
            return False
    
    def test_connection(self) -> bool:
        """
        Testa la connessione Tor facendo una richiesta di prova
        
        Returns:
            True se connessione funzionante, False altrimenti
        """
        try:
            proxy_config = self.get_proxy_config()
            if not proxy_config:
                return False
            
            response = requests.get('https://api.ipify.org?format=json', 
                                  proxies=proxy_config, timeout=15)
            
            if response.status_code == 200:
                ip = response.json().get('ip')
                logger.info(f"Connessione Tor testata con successo. IP: {ip}")
                return True
        except Exception as e:
            logger.error(f"Errore testando connessione Tor: {e}")
        return False


def create_tor_session(socks_port: int = 9050) -> Optional[requests.Session]:
    """
    Crea una session requests configurata per usare Tor
    
    Args:
        socks_port: Porta SOCKS5 di Tor
        
    Returns:
        Session configurata o None se Tor non disponibile
    """
    tor_proxy = TorProxy(socks_port=socks_port)
    
    if not tor_proxy.is_tor_available():
        logger.warning(f"Tor non disponibile sulla porta {socks_port}")
        return None
    
    session = requests.Session()
    proxy_config = tor_proxy.get_proxy_config()
    
    if proxy_config:
        session.proxies.update(proxy_config)
        logger.info(f"Session Tor creata sulla porta {socks_port}")
        return session
    
    return None
