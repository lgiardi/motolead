-- Script per ripristinare la tabella concessionari
-- ATTENZIONE: Questo eliminerà tutti i dati esistenti nella tabella!

-- 1. Prima creiamo la funzione per il trigger (se non esiste)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 2. Elimina la tabella esistente (e tutti i dati)
DROP TABLE IF EXISTS public.concessionari CASCADE;

-- 3. Ricrea la tabella con lo schema completo
CREATE TABLE public.concessionari (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  nome character varying(255) NOT NULL,
  email character varying(255) NOT NULL,
  telefono character varying(50) NULL,
  citta character varying(100) NOT NULL,
  provincia character varying(10) NOT NULL,
  regione character varying(50) NULL,
  status character varying(20) NULL DEFAULT 'pending'::character varying,
  subscription_plan character varying(50) NULL DEFAULT 'basic'::character varying,
  subscription_status character varying(20) NULL DEFAULT 'inactive'::character varying,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  anno_fondazione integer NULL,
  descrizione text NULL,
  dimensione character varying(50) NULL,
  facebook text NULL,
  instagram text NULL,
  youtube text NULL,
  immagini_officina text[] NULL,
  immagini_showroom text[] NULL,
  marchi_trattati text[] NULL,
  orari_apertura jsonb NULL,
  partita_iva character varying(20) NULL,
  pec text NULL,
  servizi text[] NULL,
  specializzazione text[] NULL,
  tipo_concessionario character varying(50) NULL,
  via text NULL,
  video_presentazione text NULL,
  recensioni jsonb NULL,
  is_attivo boolean NULL DEFAULT true,
  data_iscrizione date NULL DEFAULT CURRENT_DATE,
  user_id uuid NULL,
  ragione_sociale character varying NULL,
  cap numeric NULL,
  rea numeric NULL,
  fatturato_2024 numeric NULL,
  sito text NULL,
  
  -- Constraints
  CONSTRAINT concessionari_pkey PRIMARY KEY (id),
  CONSTRAINT concessionari_email_key UNIQUE (email),
  CONSTRAINT concessionari_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users (id),
  CONSTRAINT concessionari_status_check CHECK (
    (status)::text = ANY (
      ARRAY['pending'::character varying, 'active'::character varying, 'suspended'::character varying]::text[]
    )
  ),
  CONSTRAINT concessionari_subscription_status_check CHECK (
    (subscription_status)::text = ANY (
      ARRAY['active'::character varying, 'inactive'::character varying, 'cancelled'::character varying]::text[]
    )
  )
) TABLESPACE pg_default;

-- 4. Crea gli indici
CREATE INDEX IF NOT EXISTS idx_concessionari_status ON public.concessionari USING btree (status) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_concessionari_citta ON public.concessionari USING btree (citta) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_concessionari_user_id ON public.concessionari USING btree (user_id) TABLESPACE pg_default;

-- 5. Crea il trigger per updated_at
CREATE TRIGGER update_concessionari_updated_at 
BEFORE UPDATE ON concessionari 
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Verifica che tutto sia stato creato correttamente
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'concessionari' 
ORDER BY ordinal_position;
