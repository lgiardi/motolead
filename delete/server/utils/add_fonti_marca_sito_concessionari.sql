-- Link scheda ufficiale + email pubblicata sul sito del marchio (es. honda.it), per marca.
-- Un solo JSONB: niente colonne separate per URL/mail. Esempio:
-- {"Honda":{"url_scheda":"https://www.honda.it/motorcycles/dealers/S45823.html","email_sito":"gemotors@hondaitalia.com"}}

ALTER TABLE public.concessionari
  ADD COLUMN IF NOT EXISTS fonti_marca_sito jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.concessionari.fonti_marca_sito IS
  'Per marca: url_scheda (pagina dealer su sito ufficiale), email_sito (mail mostrata lì, non login Motolead).';

CREATE INDEX IF NOT EXISTS concessionari_fonti_marca_sito_gin
  ON public.concessionari USING gin (fonti_marca_sito);
