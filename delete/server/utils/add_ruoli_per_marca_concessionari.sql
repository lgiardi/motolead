-- Ruoli per marca (vendita / assistenza rete). Esegui in Supabase SQL Editor se non già fatto.
-- vendita: ufficiale | selezionato | senza_mandato | non_dichiarato
-- assistenza: autorizzata | non_autorizzata | non_dichiarato

ALTER TABLE public.concessionari
  ADD COLUMN IF NOT EXISTS ruoli_per_marca jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.concessionari.ruoli_per_marca IS
  'Per marca: vendita e assistenza in rete. Esempio: {"Honda":{"vendita":"selezionato","assistenza":"autorizzata"}}';

CREATE INDEX IF NOT EXISTS concessionari_ruoli_per_marca_gin
  ON public.concessionari USING gin (ruoli_per_marca);
