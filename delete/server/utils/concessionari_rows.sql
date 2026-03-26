-- =============================================================================
-- SCHEMA TARGET tabella concessionari (solo campi del form admin + funzionamento)
-- =============================================================================
-- Colonne da avere:
--   id (UUID, PK), user_id (UUID), nome, email, email_hondaitalia, url_scheda_honda_it (TEXT, opz.),
--   citta, provincia, via, cap,
--   status, ragione_sociale, telefono, prefisso_telefono, tipo_concessionario,
--   marche_ufficiali (jsonb/array), numero_civico, regione, created_at, updated_at
-- =============================================================================

-- 1) Aggiungi colonne mancanti (se non esistono)
ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS prefisso_telefono TEXT;
ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS numero_civico TEXT;
ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS regione TEXT;
ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS marche_ufficiali JSONB DEFAULT '[]';
ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 2) Se hai ancora marchi_trattati, copia in marche_ufficiali prima di droppare (esegui PRIMA dei DROP):
-- UPDATE concessionari SET marche_ufficiali = COALESCE(marchi_trattati, '[]'::jsonb) WHERE marchi_trattati IS NOT NULL;

-- 3) Rimuovi colonne in eccesso (esegui in Supabase SQL Editor)
ALTER TABLE concessionari DROP COLUMN IF EXISTS subscription_plan;
ALTER TABLE concessionari DROP COLUMN IF EXISTS subscription_status;
ALTER TABLE concessionari DROP COLUMN IF EXISTS anno_fondazione;
ALTER TABLE concessionari DROP COLUMN IF EXISTS descrizione;
ALTER TABLE concessionari DROP COLUMN IF EXISTS dimensione;
ALTER TABLE concessionari DROP COLUMN IF EXISTS facebook;
ALTER TABLE concessionari DROP COLUMN IF EXISTS instagram;
ALTER TABLE concessionari DROP COLUMN IF EXISTS youtube;
ALTER TABLE concessionari DROP COLUMN IF EXISTS immagini_officina;
ALTER TABLE concessionari DROP COLUMN IF EXISTS immagini_showroom;
ALTER TABLE concessionari DROP COLUMN IF EXISTS marchi_trattati;
ALTER TABLE concessionari DROP COLUMN IF EXISTS orari_apertura;
ALTER TABLE concessionari DROP COLUMN IF EXISTS partita_iva;
ALTER TABLE concessionari DROP COLUMN IF EXISTS pec;
ALTER TABLE concessionari DROP COLUMN IF EXISTS servizi;
ALTER TABLE concessionari DROP COLUMN IF EXISTS specializzazione;
ALTER TABLE concessionari DROP COLUMN IF EXISTS video_presentazione;
ALTER TABLE concessionari DROP COLUMN IF EXISTS recensioni;

-- La policy RLS "Anyone can view active concessionari" dipende da is_attivo: va sostituita con status
DROP POLICY IF EXISTS "Anyone can view active concessionari" ON concessionari;
CREATE POLICY "Anyone can view active concessionari"
  ON concessionari FOR SELECT
  USING (status = 'active');

ALTER TABLE concessionari DROP COLUMN IF EXISTS is_attivo;
ALTER TABLE concessionari DROP COLUMN IF EXISTS data_iscrizione;
ALTER TABLE concessionari DROP COLUMN IF EXISTS rea;
ALTER TABLE concessionari DROP COLUMN IF EXISTS fatturato_2024;
ALTER TABLE concessionari DROP COLUMN IF EXISTS sito;
ALTER TABLE concessionari DROP COLUMN IF EXISTS categoria;
ALTER TABLE concessionari DROP COLUMN IF EXISTS comune;
