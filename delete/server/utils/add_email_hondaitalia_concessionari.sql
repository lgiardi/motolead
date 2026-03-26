-- Email pubblicata sul sito Honda Italia (es. @hondaitalia.com), distinta da email/login Motolead se in futuro divergono.
-- Esegui nel SQL Editor di Supabase prima di importare CSV che includono la colonna email_hondaitalia.

ALTER TABLE public.concessionari
  ADD COLUMN IF NOT EXISTS email_hondaitalia TEXT;

COMMENT ON COLUMN public.concessionari.email_hondaitalia IS
  'Contatto email riportato su honda.it per il dealer; può coincidere con email (login) o restare storico se il login usa altro indirizzo.';
