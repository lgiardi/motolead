-- Aggiunge la colonna test_ride alla tabella moto_concessionari
-- Indica se il concessionario offre test ride per questa moto

-- Aggiungi colonna (se non esiste)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'moto_concessionari' 
    AND column_name = 'test_ride'
  ) THEN
    ALTER TABLE moto_concessionari 
    ADD COLUMN test_ride BOOLEAN DEFAULT false;
    RAISE NOTICE 'Colonna test_ride aggiunta a moto_concessionari';
  ELSE
    RAISE NOTICE 'Colonna test_ride già esistente';
  END IF;
END $$;
