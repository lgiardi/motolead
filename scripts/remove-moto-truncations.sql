-- Rimuove tutti i troncamenti dalla tabella moto
-- Converte tutte le colonne VARCHAR(n) in TEXT per eliminare i limiti di lunghezza
-- Esegui questo script nel SQL Editor di Supabase: https://supabase.com/dashboard -> SQL Editor

DO $$
DECLARE
  col RECORD;
BEGIN
  FOR col IN 
    SELECT column_name, data_type, character_maximum_length
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'moto' 
      AND (data_type = 'character varying' OR data_type = 'character')
  LOOP
    EXECUTE format(
      'ALTER TABLE moto ALTER COLUMN %I TYPE TEXT USING %I::TEXT',
      col.column_name,
      col.column_name
    );
    RAISE NOTICE 'Colonna % convertita da % in TEXT', col.column_name, col.data_type;
  END LOOP;
END $$;
