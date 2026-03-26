-- =============================================================================
-- Tabella inclusi_nel_prezzo - voci configurabili dall'amministratore
-- Esegui nel SQL Editor di Supabase (Dashboard → SQL Editor)
-- =============================================================================

CREATE TABLE IF NOT EXISTS inclusi_nel_prezzo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chiave TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  ordine INT DEFAULT 0,
  attivo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Seed delle 5 voci attuali (retrocompatibilità con moto_concessionari.promozioni)
INSERT INTO inclusi_nel_prezzo (chiave, label, ordine) VALUES
  ('bollaInclusa', 'Bolla inclusa', 1),
  ('messaSuStrada', 'Messa su strada gratis', 2),
  ('garanziaEstesa', 'Garanzia estesa 2 anni', 3),
  ('primaRevisione', 'Prima revisione gratis', 4),
  ('assicurazioneScontata', 'Assicurazione scontata', 5)
ON CONFLICT (chiave) DO NOTHING;
