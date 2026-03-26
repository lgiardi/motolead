"""
Modulo per mappare e normalizzare i dati estratti ai campi CSV
"""

import re
import json
from typing import Dict, Any, Optional, Tuple


def clean_numeric_value(value: str) -> Optional[str]:
    """
    Pulisce e normalizza valori numerici
    
    Args:
        value: Stringa con valore numerico
        
    Returns:
        Stringa pulita o '' se "n.d." o vuoto (mantiene "n.d." come stringa vuota per CSV)
    """
    if not value or value.strip() == '':
        return ''
    # Mantieni "n.d." come stringa vuota per i campi numerici
    if value.strip().lower() in ['n.d.', 'n/a', '-']:
        return ''
    
    # Rimuovi spazi extra
    value = value.strip()
    
    # Gestisci valori con unità di misura (evita "|l|" che corrompe la parola "litri")
    value = re.sub(
        r'\s*(mm|cm|m|kg|g|lt|litri?|cc|cv|kw|hp|rpm|nm|€|eur|euro)(?=\s|$)\s*',
        '',
        value,
        flags=re.IGNORECASE,
    )
    
    # Rimuovi punti come separatori migliaia e sostituisci virgole con punti per decimali
    # Pattern: 12.290 € -> 12290, 58,6 -> 58.6
    value = value.replace('.', '').replace(',', '.')
    
    return value.strip()


def extract_number(value: str) -> Optional[float]:
    """
    Estrae numero da una stringa
    
    Args:
        value: Stringa con numero
        
    Returns:
        Numero float o None
    """
    cleaned = clean_numeric_value(value)
    if not cleaned:
        return None
    
    try:
        # Estrai solo numeri e punto/virgola decimale
        match = re.search(r'[\d,\.]+', cleaned.replace(',', '.'))
        if match:
            return float(match.group().replace(',', '.'))
    except (ValueError, AttributeError):
        pass
    
    return None


def parse_power(value: str) -> Optional[str]:
    """
    Estrae potenza in CV da formato "58,6 CV - 43,1 kW - 6.750 rpm"
    
    Args:
        value: Stringa con potenza
        
    Returns:
        Valore CV come stringa o None
    """
    if not value or value.lower() in ['n.d.', 'n/a', '-', '']:
        return ''
    
    # Cerca pattern CV
    match = re.search(r'([\d,\.]+)\s*CV', value, re.IGNORECASE)
    if match:
        return match.group(1).replace(',', '.')
    
    return clean_numeric_value(value)


def parse_torque(value: str) -> Optional[str]:
    """
    Estrae coppia in Nm da formato "69 Nm - 4.750 rpm" o "31,5Nm- 5.250rpm"
    
    Args:
        value: Stringa con coppia
        
    Returns:
        Valore Nm come stringa pulita o ''
    """
    if not value or value.lower() in ['n.d.', 'n/a', '-', '']:
        return ''
    
    # Cerca pattern Nm (con o senza spazi, con o senza trattino dopo)
    # Pattern: "31,5Nm- 5.250rpm" o "69 Nm - 4.750 rpm"
    match = re.search(r'([\d,\.]+)\s*Nm', value, re.IGNORECASE)
    if match:
        return match.group(1).replace(',', '.')
    
    # Se non trova Nm, prova a estrarre solo il numero
    return clean_numeric_value(value)


def parse_price(value: str) -> Optional[str]:
    """
    Estrae prezzo rimuovendo simbolo € e spazi
    
    Args:
        value: Stringa con prezzo (es. "12.290 €")
        
    Returns:
        Prezzo come stringa numerica
    """
    if not value or value.lower() in ['n.d.', 'n/a', '-', '']:
        return ''
    
    # Rimuovi € e spazi, normalizza formato
    cleaned = value.replace('€', '').replace('EUR', '').replace('euro', '').strip()
    cleaned = cleaned.replace('.', '').replace(',', '.')
    
    num = extract_number(cleaned)
    if num is not None:
        return str(int(num)) if num.is_integer() else str(num)
    
    return ''


def parse_boolean(value: str) -> str:
    """
    Converte "Sì"/"No" in true/false
    
    Args:
        value: Stringa con valore booleano
        
    Returns:
        "true" o "false" come stringa
    """
    if not value:
        return 'false'
    
    value_lower = value.lower().strip()
    if value_lower in ['sì', 'si', 'yes', 'true', '1', 's']:
        return 'true'
    elif value_lower in ['no', 'false', '0', 'n']:
        return 'false'
    
    return 'false'


def parse_colors(value: str) -> Tuple[str, str]:
    """
    Estrae colori e formatta come richiesto
    
    Args:
        value: Stringa con colori
        
    Returns:
        Tupla (colore, colori_json)
    """
    if not value or value.lower() in ['n.d.', 'n/a', '-', '']:
        return ('', '[]')
    
    # Separa colori per virgola o altro separatore
    colors = [c.strip() for c in re.split(r'[,;]', value) if c.strip()]
    
    if not colors:
        return ('', '[]')
    
    # Primo colore
    first_color = colors[0]
    
    # Array JSON di tutti i colori
    colors_json = json.dumps(colors, ensure_ascii=False)
    
    # Stringa separata da virgole per campo colore
    colors_str = ','.join(colors)
    
    return (colors_str, colors_json)


def combine_brake_info(brake_type: str, brake_size: str) -> str:
    """
    Combina tipo e misura freno
    
    Args:
        brake_type: Tipo freno (es. "doppio disco")
        brake_size: Misura freno (es. "310 mm")
        
    Returns:
        Stringa combinata
    """
    parts = [p.strip() for p in [brake_type, brake_size] if p and p.lower() not in ['n.d.', 'n/a', '-', '']]
    return ' '.join(parts) if parts else ''


def map_sections_to_csv_fields(sections: Dict[str, Dict[str, str]], images: list, url: str) -> Dict[str, Any]:
    """
    Mappa i dati estratti dalle sezioni HTML ai campi CSV
    
    Args:
        sections: Dizionario con dati delle sezioni
        images: Lista URL immagini
        url: URL della pagina
        
    Returns:
        Dizionario con tutti i campi CSV mappati
    """
    # Inizializza tutti i campi CSV
    csv_data = {
        'id': '',
        'marca': '',
        'modello': '',
        'allestimento': '',
        'categoria': '',
        'cilindrata': '',
        'prezzo': '',
        'potenza': '',
        'peso_a_secco': '',
        'peso_in_ordine_di_marcia': '',
        'alimentazione': '',
        'trasmissione': '',
        'frizione': '',
        'rapporti': '',
        'lunghezza': '',
        'larghezza': '',
        'altezza': '',
        'altezza_minima_da_terra': '',
        'altezza_sella_da_terra_min': '',
        'altezza_sella_da_terra_max': '',
        'interasse': '',
        'freno_anteriore': '',
        'freno_posteriore': '',
        'abs': '',
        'ruota_anteriore': '',
        'ruota_posteriore': '',
        'tipo_ruote': '',
        'capacita_serbatoio_carburante': '',
        'capacita_riserva_carburante': '',
        'consumo_medio_vmtc': '',
        'colore': '',
        'colori': '',
        'anno_inizio_produzione': '',
        'anno_fine_produzione': '',
        'garanzia': '',
        'optional': '',
        'immagine_copertina': '',
        'immagini_gallery': '',
        'link': url,
        'alesaggio': '',
        'corsa': '',
        'cilindri': '',
        'configurazione_cilindri': '',
        'disposizione_cilindri': '',
        'inclinazione_cilindri': '',
        'inclinazione_cilindri_av': '',
        'raffreddamento': '',
        'avviamento': '',
        'numero_valvole': '',
        'distribuzione': '',
        'coppia': '',
        'ride_by_wire': '',
        'controllo_trazione': '',
        'mappe_motore': '',
        'emissioni': '',
        'depotenziata': '',
        'tipologia_cambio': '',
        'numero_marce': '',
        'presenza_retromarcia': '',
        'trasmissione_finale': '',
        'telaio': '',
        'sospensione_anteriore': '',
        'escursione_anteriore': '',
        'sospensione_posteriore': '',
        'escursione_posteriore': '',
        'tipo_freno_anteriore': '',
        'misura_freno_anteriore': '',
        'tipo_freno_posteriore': '',
        'misura_freno_posteriore': '',
        'misura_cerchio_anteriore': '',
        'pneumatico_anteriore': '',
        'misura_cerchio_posteriore': '',
        'pneumatico_posteriore': '',
        'batteria': '',
        'capacita': '',
        'autonomia_e_durata': '',
        'batteria_secondaria': '',
        'tempi': '',
        'tipo_motore': '',
        'is_disponibile': 'true',
        'is_promozione': 'false',
    }
    
    # Estrai sezioni
    scheda = sections.get('scheda_tecnica', {})
    misure = sections.get('misure', {})
    motore = sections.get('motore', {})
    ciclistica = sections.get('ciclistica', {})
    batteria = sections.get('batteria', {})
    
    # Helper per convertire "n.d." in "non dichiarato" per campi TEXT
    def convert_nd_to_non_dichiarato(value: str) -> str:
        """Converte 'n.d.' in 'non dichiarato' per campi TEXT"""
        if not value or value.strip() == '':
            return ''
        if value.strip().lower() in ['n.d.', 'n/a']:
            return 'non dichiarato'
        return value.strip()
    
    # Mappa Scheda tecnica
    csv_data['marca'] = scheda.get('Marca', '').strip()
    csv_data['modello'] = scheda.get('Modello', '').strip()
    csv_data['allestimento'] = scheda.get('Allestimento', '').strip()
    csv_data['categoria'] = scheda.get('Categoria', '').strip()
    csv_data['prezzo'] = parse_price(scheda.get('Prezzo', ''))
    csv_data['anno_inizio_produzione'] = clean_numeric_value(scheda.get('Inizio produzione', ''))
    csv_data['anno_fine_produzione'] = clean_numeric_value(scheda.get('Fine produzione', ''))
    csv_data['garanzia'] = convert_nd_to_non_dichiarato(scheda.get('Garanzia', ''))
    csv_data['optional'] = convert_nd_to_non_dichiarato(scheda.get('Optional', ''))
    
    # Mappa Misure
    csv_data['lunghezza'] = clean_numeric_value(misure.get('Lunghezza', ''))
    csv_data['larghezza'] = clean_numeric_value(misure.get('Larghezza', ''))
    csv_data['altezza'] = clean_numeric_value(misure.get('Altezza', ''))
    csv_data['altezza_minima_da_terra'] = clean_numeric_value(misure.get('Altezza minima da terra', ''))
    csv_data['altezza_sella_da_terra_min'] = clean_numeric_value(misure.get('Altezza sella da terra MIN', ''))
    csv_data['altezza_sella_da_terra_max'] = clean_numeric_value(misure.get('Altezza sella da terra MAX', ''))
    csv_data['interasse'] = clean_numeric_value(misure.get('Interasse', ''))
    csv_data['peso_a_secco'] = clean_numeric_value(misure.get('Peso a secco', ''))
    csv_data['peso_in_ordine_di_marcia'] = clean_numeric_value(misure.get('Peso in ordine di marcia', ''))
    
    # Mappa Motore
    csv_data['cilindrata'] = clean_numeric_value(motore.get('Cilindrata', ''))
    csv_data['potenza'] = parse_power(motore.get('Potenza', ''))
    csv_data['alimentazione'] = motore.get('Alimentazione', '').strip()
    csv_data['trasmissione'] = motore.get('Tipologia cambio', '').strip()
    csv_data['frizione'] = motore.get('Frizione', '').strip()
    csv_data['rapporti'] = clean_numeric_value(motore.get('Numero marce', ''))
    csv_data['alesaggio'] = clean_numeric_value(motore.get('Alesaggio', ''))
    csv_data['corsa'] = clean_numeric_value(motore.get('Corsa', ''))
    csv_data['cilindri'] = clean_numeric_value(motore.get('Cilindri', ''))
    csv_data['configurazione_cilindri'] = convert_nd_to_non_dichiarato(motore.get('Configurazione cilindri', ''))
    csv_data['disposizione_cilindri'] = convert_nd_to_non_dichiarato(motore.get('Disposizione cilindri', ''))
    
    # Inclinazione cilindri: mantieni anche "-" come valore (campo TEXT)
    inclinazione = motore.get('Inclinazione cilindri', '').strip()
    if inclinazione:
        if inclinazione.lower() == 'n.d.':
            csv_data['inclinazione_cilindri'] = 'non dichiarato'
        elif inclinazione == '-':
            csv_data['inclinazione_cilindri'] = '-'
        else:
            csv_data['inclinazione_cilindri'] = inclinazione
    
    csv_data['inclinazione_cilindri_av'] = clean_numeric_value(motore.get('Inclinazione cilindri a V', ''))
    csv_data['raffreddamento'] = motore.get('Raffreddamento', '').strip()
    csv_data['avviamento'] = motore.get('Avviamento', '').strip()
    csv_data['numero_valvole'] = clean_numeric_value(motore.get('Numero valvole', ''))
    csv_data['distribuzione'] = motore.get('Distribuzione', '').strip()
    # Coppia: estrai solo il valore Nm
    coppia_raw = motore.get('Coppia', '').strip()
    csv_data['coppia'] = parse_torque(coppia_raw) if coppia_raw else ''
    
    # Ride by Wire: converti in Si/No (campo TEXT, non BOOLEAN)
    ride_by_wire_raw = motore.get('Ride by Wire', '').strip()
    if ride_by_wire_raw:
        value_lower = ride_by_wire_raw.lower()
        csv_data['ride_by_wire'] = 'Si' if value_lower in ['sì', 'si', 'yes', 'true', '1', 's'] else 'No'
    else:
        csv_data['ride_by_wire'] = 'No'
    
    # Controllo trazione: converti in Si/No (campo TEXT, non BOOLEAN)
    controllo_trazione_raw = motore.get('Controllo trazione', '').strip()
    if controllo_trazione_raw:
        value_lower = controllo_trazione_raw.lower()
        csv_data['controllo_trazione'] = 'Si' if value_lower in ['sì', 'si', 'yes', 'true', '1', 's'] else 'No'
    else:
        csv_data['controllo_trazione'] = 'No'
    csv_data['mappe_motore'] = clean_numeric_value(motore.get('Mappe motore', ''))
    csv_data['emissioni'] = motore.get('Emissioni', '').strip()
    csv_data['depotenziata'] = parse_boolean(motore.get('Depotenziata', ''))
    csv_data['tipologia_cambio'] = motore.get('Tipologia cambio', '').strip()
    csv_data['numero_marce'] = clean_numeric_value(motore.get('Numero marce', ''))
    csv_data['presenza_retromarcia'] = parse_boolean(motore.get('Presenza retromarcia', ''))
    csv_data['trasmissione_finale'] = motore.get('Trasmissione finale', '').strip()
    csv_data['tempi'] = clean_numeric_value(motore.get('Tempi', ''))
    csv_data['tipo_motore'] = motore.get('Tipo motore', '').strip()
    csv_data['consumo_medio_vmtc'] = clean_numeric_value(motore.get('Consumo medio VMTC', ''))
    csv_data['capacita_serbatoio_carburante'] = clean_numeric_value(motore.get('Capacità serbatoio carburante', ''))
    # Capacità riserva: se è "n.d." mantieni come "non dichiarato" (campo TEXT)
    capacita_riserva = motore.get('Capacità riserva carburante', '').strip()
    if capacita_riserva.lower() == 'n.d.':
        csv_data['capacita_riserva_carburante'] = 'non dichiarato'
    else:
        csv_data['capacita_riserva_carburante'] = clean_numeric_value(capacita_riserva)
    
    # Mappa Ciclistica
    csv_data['telaio'] = convert_nd_to_non_dichiarato(ciclistica.get('Telaio', ''))
    csv_data['sospensione_anteriore'] = ciclistica.get('Sospensione anteriore', '').strip()
    csv_data['escursione_anteriore'] = clean_numeric_value(ciclistica.get('Escursione anteriore', ''))
    csv_data['sospensione_posteriore'] = ciclistica.get('Sospensione posteriore', '').strip()
    csv_data['escursione_posteriore'] = clean_numeric_value(ciclistica.get('Escursione posteriore', ''))
    
    brake_type_front = ciclistica.get('Tipo freno anteriore', '').strip()
    brake_size_front = ciclistica.get('Misura freno anteriore', '').strip()
    csv_data['freno_anteriore'] = combine_brake_info(brake_type_front, brake_size_front)
    csv_data['tipo_freno_anteriore'] = brake_type_front
    csv_data['misura_freno_anteriore'] = clean_numeric_value(brake_size_front)
    
    brake_type_rear = ciclistica.get('Tipo freno posteriore', '').strip()
    brake_size_rear = ciclistica.get('Misura freno posteriore', '').strip()
    csv_data['freno_posteriore'] = combine_brake_info(brake_type_rear, brake_size_rear)
    csv_data['tipo_freno_posteriore'] = brake_type_rear
    csv_data['misura_freno_posteriore'] = clean_numeric_value(brake_size_rear)
    
    csv_data['abs'] = parse_boolean(ciclistica.get('ABS', ''))
    csv_data['ruota_anteriore'] = ciclistica.get('Pneumatico anteriore', '').strip()
    csv_data['ruota_posteriore'] = ciclistica.get('Pneumatico posteriore', '').strip()
    csv_data['tipo_ruote'] = ciclistica.get('Tipo ruote', '').strip()
    
    # Estrai misura cerchio dalle ruote (es. "15 pollici" da "Misura cerchio anteriore")
    csv_data['misura_cerchio_anteriore'] = clean_numeric_value(ciclistica.get('Misura cerchio anteriore', ''))
    csv_data['misura_cerchio_posteriore'] = clean_numeric_value(ciclistica.get('Misura cerchio posteriore', ''))
    
    # Pneumatici (già mappati come ruota_anteriore/posteriore, ma aggiungiamo anche i campi specifici)
    csv_data['pneumatico_anteriore'] = ciclistica.get('Pneumatico anteriore', '').strip()
    csv_data['pneumatico_posteriore'] = ciclistica.get('Pneumatico posteriore', '').strip()
    
    # Mappa Batteria
    csv_data['batteria'] = convert_nd_to_non_dichiarato(batteria.get('Batteria', ''))
    csv_data['capacita'] = batteria.get('Capacità', '').strip()
    csv_data['autonomia_e_durata'] = convert_nd_to_non_dichiarato(batteria.get('Autonomia e durata', ''))
    csv_data['batteria_secondaria'] = convert_nd_to_non_dichiarato(batteria.get('Batteria secondaria', ''))
    
    # Mappa immagini
    if images:
        csv_data['immagine_copertina'] = images[0]
        csv_data['immagini_gallery'] = json.dumps(images, ensure_ascii=False)
    else:
        csv_data['immagini_gallery'] = '[]'
    
    # Colori (da implementare se disponibili nelle sezioni)
    # Per ora lasciamo vuoto, da estrarre da altre fonti se disponibili
    
    return csv_data
