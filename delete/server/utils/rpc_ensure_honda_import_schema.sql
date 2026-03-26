-- =============================================================================
-- RPC per import Honda: crea colonne mancanti via API (PostgREST .rpc), senza URI Postgres.
-- Esegui UNA VOLTA nel SQL Editor Supabase, poi `pnpm run import:honda-dealers` userà solo la service role.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.ensure_honda_import_schema()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Mail e URL ufficiali per marchio: usare fonti_marca_sito->[Marca] (email_sito, url_scheda), non colonne flat su concessionari.
  ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS marche_config JSONB NOT NULL DEFAULT '[]'::jsonb;
  ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS marche_ufficiali JSONB DEFAULT '[]'::jsonb;
  ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS marche_selezionate JSONB DEFAULT '[]'::jsonb;
  ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS ruoli_per_marca JSONB DEFAULT '{}'::jsonb;
  ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS fonti_marca_sito JSONB DEFAULT '{}'::jsonb;

  ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_via TEXT;
  ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_numero_civico TEXT;
  ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_cap TEXT;
  ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_citta TEXT;
  ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_provincia TEXT;
  ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_regione TEXT;

  ALTER TABLE public.concessionario_sedi ADD COLUMN IF NOT EXISTS marche_config JSONB NOT NULL DEFAULT '[]'::jsonb;

  RETURN json_build_object('ok', true);
END;
$$;

COMMENT ON FUNCTION public.ensure_honda_import_schema() IS
  'DDL idempotente per import dealer Honda; chiamabile solo da service_role via supabase.rpc.';

REVOKE ALL ON FUNCTION public.ensure_honda_import_schema() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_honda_import_schema() TO postgres;
GRANT EXECUTE ON FUNCTION public.ensure_honda_import_schema() TO service_role;
