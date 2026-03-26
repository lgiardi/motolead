-- URL pagina dealer su honda.it (scheda ufficiale), duplicato comodo oltre a fonti_marca_sito JSON.
-- Esegui nel SQL Editor di Supabase prima di importare CSV che includono url_scheda_honda_it.

ALTER TABLE public.concessionari
  ADD COLUMN IF NOT EXISTS url_scheda_honda_it TEXT;

COMMENT ON COLUMN public.concessionari.url_scheda_honda_it IS
  'Link alla pagina del dealer su honda.it (motorcycles/dealers/S….html); allineato a fonti_marca_sito.Honda.url_scheda.';
