-- =============================================================================
-- concessionario_org_sede.sql — UNICO SCRIPT (schema + backfill)
-- Esegui tutto il file in Supabase SQL Editor, in un colpo solo.
--
-- Idempotente: CREATE/ALTER IF NOT EXISTS; INSERT con NOT EXISTS; UPDATE mirati.
-- cap/telefono possono essere numeric → ::text prima di trim().
-- Colonne JSON su concessionari: aggiunte se mancano (1b) prima dell’INSERT sedi.
--
-- RLS: le nuove tabelle non abilitano RLS qui; allinea le policy come su concessionari
-- se esponi dati ad anon/authenticated oltre al service role.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- PARTE A — SCHEMA
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.concessionario_organizzazioni (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  ragione_sociale TEXT,
  partita_iva TEXT,
  codice_rea TEXT,
  codice_sdi TEXT,
  abbonamento_periodo TEXT DEFAULT 'annual',
  abbonamento_stato TEXT,
  abbonamento_metodo TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  stripe_price_id TEXT,
  paypal_subscription_id TEXT,
  paypal_payer_id TEXT,
  bonifico_riferimento TEXT,
  bonifico_importo_cent BIGINT,
  bonifico_richiesto_il TIMESTAMPTZ,
  bonifico_confermato_il TIMESTAMPTZ,
  abbonamento_periodo_inizio TIMESTAMPTZ,
  abbonamento_periodo_fine TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.concessionario_organizzazioni IS 'Testata azienda collegata al login dealer; P.IVA/REA/SDI e abbonamento Motolead.';

CREATE TABLE IF NOT EXISTS public.concessionario_sedi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizzazione_id UUID NOT NULL REFERENCES public.concessionario_organizzazioni(id) ON DELETE CASCADE,
  nome TEXT,
  legacy_concessionario_id UUID UNIQUE REFERENCES public.concessionari(id) ON DELETE CASCADE,
  via TEXT,
  cap TEXT,
  citta TEXT,
  provincia TEXT,
  regione TEXT,
  numero_civico TEXT,
  telefono TEXT,
  prefisso_telefono TEXT,
  tipo_concessionario TEXT,
  status TEXT DEFAULT 'pending',
  marche_ufficiali JSONB NOT NULL DEFAULT '[]'::jsonb,
  marche_selezionate JSONB NOT NULL DEFAULT '[]'::jsonb,
  ruoli_per_marca JSONB NOT NULL DEFAULT '{}'::jsonb,
  fonti_marca_sito JSONB NOT NULL DEFAULT '{}'::jsonb,
  offre_vendita BOOLEAN NOT NULL DEFAULT true,
  offre_assistenza BOOLEAN NOT NULL DEFAULT true,
  offre_noleggio BOOLEAN NOT NULL DEFAULT false,
  telefono_vendita TEXT,
  email_vendita TEXT,
  telefono_assistenza TEXT,
  email_assistenza TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_concessionario_sedi_org ON public.concessionario_sedi (organizzazione_id);
CREATE INDEX IF NOT EXISTS idx_concessionario_sedi_legacy ON public.concessionario_sedi (legacy_concessionario_id);

COMMENT ON TABLE public.concessionario_sedi IS 'Sedi operative; legacy_concessionario_id = riga concessionari.';

ALTER TABLE public.concessionario_organizzazioni
  ADD COLUMN IF NOT EXISTS fatturazione_sede_id UUID REFERENCES public.concessionario_sedi(id) ON DELETE SET NULL;

ALTER TABLE public.concessionari
  ADD COLUMN IF NOT EXISTS organizzazione_id UUID REFERENCES public.concessionario_organizzazioni(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_concessionari_organizzazione_id ON public.concessionari (organizzazione_id);

ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS partita_iva TEXT;
ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS codice_rea TEXT;
ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS codice_sdi TEXT;

COMMENT ON COLUMN public.concessionari.partita_iva IS 'Retrocompat admin; fonte canonica su concessionario_organizzazioni.';
COMMENT ON COLUMN public.concessionari.codice_rea IS 'Retrocompat admin; fonte canonica su concessionario_organizzazioni.';
COMMENT ON COLUMN public.concessionari.codice_sdi IS 'Retrocompat admin; fonte canonica su concessionario_organizzazioni.';

ALTER TABLE public.moto_usate ADD COLUMN IF NOT EXISTS concessionario_sede_id UUID REFERENCES public.concessionario_sedi(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_moto_usate_concessionario_sede_id ON public.moto_usate (concessionario_sede_id);

ALTER TABLE public.servizi_concessionari ADD COLUMN IF NOT EXISTS concessionario_sede_id UUID REFERENCES public.concessionario_sedi(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_servizi_conc_sede_id ON public.servizi_concessionari (concessionario_sede_id);

ALTER TABLE public.moto_concessionari ADD COLUMN IF NOT EXISTS concessionario_sede_id UUID REFERENCES public.concessionario_sedi(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_moto_conc_sede_id ON public.moto_concessionari (concessionario_sede_id);

-- =============================================================================
-- PARTE B — BACKFILL
-- =============================================================================

INSERT INTO public.concessionario_organizzazioni (
  id, user_id, nome, email, ragione_sociale,
  partita_iva, codice_rea, codice_sdi,
  created_at, updated_at
)
SELECT DISTINCT ON (c.user_id)
  gen_random_uuid(),
  c.user_id,
  COALESCE(NULLIF(trim(COALESCE(c.nome::text, '')), ''), 'Concessionario'),
  COALESCE(NULLIF(trim(COALESCE(c.email::text, '')), ''), 'noreply@placeholder.local'),
  NULLIF(trim(COALESCE(c.ragione_sociale::text, '')), ''),
  NULLIF(trim(COALESCE(c.partita_iva::text, '')), ''),
  NULLIF(trim(COALESCE(c.codice_rea::text, '')), ''),
  NULLIF(trim(COALESCE(c.codice_sdi::text, '')), ''),
  COALESCE(c.created_at, now()),
  COALESCE(c.updated_at, now())
FROM public.concessionari c
WHERE c.user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.concessionario_organizzazioni o WHERE o.user_id = c.user_id)
ORDER BY c.user_id, c.created_at ASC NULLS LAST;

ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS marche_ufficiali JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS marche_selezionate JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS ruoli_per_marca JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS fonti_marca_sito JSONB DEFAULT '{}'::jsonb;

INSERT INTO public.concessionario_sedi (
  id, organizzazione_id, nome, legacy_concessionario_id,
  via, cap, citta, provincia, regione, numero_civico,
  telefono, prefisso_telefono, tipo_concessionario, status,
  marche_ufficiali, marche_selezionate, ruoli_per_marca, fonti_marca_sito,
  created_at, updated_at
)
SELECT
  gen_random_uuid(),
  o.id,
  NULLIF(trim(COALESCE(c.nome::text, '')), ''),
  c.id,
  NULLIF(trim(COALESCE(c.via::text, '')), ''),
  NULLIF(trim(COALESCE(c.cap::text, '')), ''),
  NULLIF(trim(COALESCE(c.citta::text, '')), ''),
  NULLIF(trim(COALESCE(c.provincia::text, '')), ''),
  NULLIF(trim(COALESCE(c.regione::text, '')), ''),
  NULLIF(trim(COALESCE(c.numero_civico::text, '')), ''),
  NULLIF(trim(COALESCE(c.telefono::text, '')), ''),
  NULLIF(trim(COALESCE(c.prefisso_telefono::text, '')), ''),
  NULLIF(trim(COALESCE(c.tipo_concessionario::text, '')), ''),
  COALESCE(NULLIF(trim(COALESCE(c.status::text, '')), ''), 'pending'),
  COALESCE(c.marche_ufficiali, '[]'::jsonb),
  COALESCE(c.marche_selezionate, '[]'::jsonb),
  COALESCE(c.ruoli_per_marca, '{}'::jsonb),
  COALESCE(c.fonti_marca_sito, '{}'::jsonb),
  COALESCE(c.created_at, now()),
  COALESCE(c.updated_at, now())
FROM public.concessionari c
INNER JOIN public.concessionario_organizzazioni o ON o.user_id = c.user_id
WHERE NOT EXISTS (SELECT 1 FROM public.concessionario_sedi s WHERE s.legacy_concessionario_id = c.id);

UPDATE public.concessionario_organizzazioni o
SET
  partita_iva = COALESCE(NULLIF(trim(COALESCE(o.partita_iva::text, '')), ''), src.piva),
  codice_rea = COALESCE(NULLIF(trim(COALESCE(o.codice_rea::text, '')), ''), src.rea),
  codice_sdi = COALESCE(NULLIF(trim(COALESCE(o.codice_sdi::text, '')), ''), src.sdi),
  updated_at = now()
FROM (
  SELECT DISTINCT ON (c.user_id)
    c.user_id,
    NULLIF(trim(COALESCE(c.partita_iva::text, '')), '') AS piva,
    NULLIF(trim(COALESCE(c.codice_rea::text, '')), '') AS rea,
    NULLIF(trim(COALESCE(c.codice_sdi::text, '')), '') AS sdi
  FROM public.concessionari c
  WHERE c.user_id IS NOT NULL
  ORDER BY c.user_id, c.updated_at DESC NULLS LAST
) src
WHERE o.user_id = src.user_id;

UPDATE public.concessionari c
SET organizzazione_id = o.id
FROM public.concessionario_organizzazioni o
WHERE c.user_id = o.user_id
  AND c.organizzazione_id IS DISTINCT FROM o.id;

UPDATE public.moto_usate mu
SET concessionario_sede_id = x.sede_id
FROM (
  SELECT mu2.id AS mu_id,
    (
      SELECT s.id
      FROM public.concessionario_sedi s
      INNER JOIN public.concessionari c ON c.id = s.legacy_concessionario_id
      WHERE c.user_id = mu2.venditore_id
      ORDER BY s.created_at ASC NULLS LAST
      LIMIT 1
    ) AS sede_id
  FROM public.moto_usate mu2
  WHERE mu2.concessionario_sede_id IS NULL
) x
WHERE mu.id = x.mu_id AND x.sede_id IS NOT NULL;

UPDATE public.servizi_concessionari sc
SET concessionario_sede_id = s.id
FROM public.concessionario_sedi s
WHERE s.legacy_concessionario_id = sc.concessionario_id
  AND sc.concessionario_sede_id IS NULL;

UPDATE public.moto_concessionari mc
SET concessionario_sede_id = s.id
FROM public.concessionario_sedi s
WHERE s.legacy_concessionario_id = mc.concessionario_id
  AND mc.concessionario_sede_id IS NULL;

-- =============================================================================
-- marche_config: righe { marca, qualifica, vendita?, assistenza? } (admin UI)
-- Esegui se l’API salva marche_config e PostgREST restituisce errore colonna mancante.
-- =============================================================================
ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS marche_config JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.concessionario_sedi ADD COLUMN IF NOT EXISTS marche_config JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Indirizzo fatturazione / sede legale (≠ sedi operative)
ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_via TEXT;
ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_numero_civico TEXT;
ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_cap TEXT;
ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_citta TEXT;
ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_provincia TEXT;
ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_regione TEXT;
