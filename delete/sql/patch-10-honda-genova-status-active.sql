-- Solo aggiornamento status → active per i 10 concessionari Honda Genova (seed UUID fissi)
UPDATE public.concessionari
SET status = 'active', updated_at = now()
WHERE id IN (
  'c0ffe100-0010-4000-8000-000000000001'::uuid,
  'c0ffe100-0010-4000-8000-000000000002'::uuid,
  'c0ffe100-0010-4000-8000-000000000003'::uuid,
  'c0ffe100-0010-4000-8000-000000000004'::uuid,
  'c0ffe100-0010-4000-8000-000000000005'::uuid,
  'c0ffe100-0010-4000-8000-000000000006'::uuid,
  'c0ffe100-0010-4000-8000-000000000007'::uuid,
  'c0ffe100-0010-4000-8000-000000000008'::uuid,
  'c0ffe100-0010-4000-8000-000000000009'::uuid,
  'c0ffe100-0010-4000-8000-00000000000a'::uuid
);
