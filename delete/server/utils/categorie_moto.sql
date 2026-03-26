-- =============================================================================
-- Tabella categorie_moto - tipologie configurabili (Scooter, Naked, …)
-- Esegui nel SQL Editor di Supabase (Dashboard → SQL Editor)
-- =============================================================================

CREATE TABLE IF NOT EXISTS categorie_moto (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  nome TEXT UNIQUE NOT NULL,
  ordine INT DEFAULT 0,
  attivo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categorie_moto_attivo_ordine ON categorie_moto (attivo, ordine);

-- Seed allineato a categoryToSlug legacy in server/api/motos.get.ts
INSERT INTO categorie_moto (slug, nome, ordine) VALUES
  ('naked', 'Naked', 10),
  ('scooter', 'Scooter Ruote alte', 20),
  ('scooter', 'Scooter Ruote basse', 25),
  ('turismo', 'Turismo', 30),
  ('sportive', 'Sportive', 40),
  ('enduro', 'Enduro Stradale', 50),
  ('adventure', 'Adventure', 60),
  ('cruiser', 'Cruiser', 70),
  ('touring', 'Touring', 80),
  ('moto', 'Altro', 90),
  ('moto', 'Moto', 95),
  ('scooter', 'Scooter', 15)
ON CONFLICT (nome) DO NOTHING;

-- Nota: stesso slug può comparire su più nomi (es. più varianti Scooter → scooter)

-- =============================================================================
-- Colonna colori sul catalogo moto (jsonb array di { nome, hex? } o stringhe)
-- Solo se non esiste già
-- =============================================================================
ALTER TABLE moto ADD COLUMN IF NOT EXISTS colori JSONB DEFAULT '[]'::jsonb;
