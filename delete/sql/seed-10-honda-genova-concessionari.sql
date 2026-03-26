-- =============================================================================
-- Seed: 10 concessionari Honda (Genova) — Auth + concessionari + utenti
-- =============================================================================
-- Password (tutti): Judin6lt#123
-- Email: @motolead.it
--
-- Esegui UNA VOLTA nel Supabase SQL Editor.
-- Se auth.users non ha is_sso_user / is_anonymous, rimuovi quelle colonne dall'INSERT.
-- =============================================================================

BEGIN;

SET LOCAL search_path TO public, extensions;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

WITH inst AS (
  SELECT COALESCE(
    (SELECT instance_id FROM auth.users LIMIT 1),
    (SELECT id FROM auth.instances LIMIT 1)
  ) AS instance_id
),
src AS (
  SELECT * FROM (VALUES
    ('c0ffe100-0010-4000-8000-000000000001'::uuid, 'janua.maddaloni@motolead.it', 'Janua Service', 'JANUA SERVICE SRL', 'ufficiale', 'Maddaloni, 9-17', 16129::numeric, 'Genova', 'GE', 'Liguria', '010 312588'),
    ('c0ffe100-0010-4000-8000-000000000002'::uuid, 'janua.marconi@motolead.it', 'Janua Service Marconi', 'JANUA SERVICE SRL', 'ufficiale', 'Corso Guglielmo Marconi, 38/40R', 16126::numeric, 'Genova', 'GE', 'Liguria', '010 5530255'),
    ('c0ffe100-0010-4000-8000-000000000003'::uuid, 'qracer.genova@motolead.it', 'Qracer', 'QRACER SRL', 'ufficiale', 'Corso Europa, 169/195', 16132::numeric, 'Genova', 'GE', 'Liguria', '010 322432'),
    ('c0ffe100-0010-4000-8000-000000000004'::uuid, 'motoservice2.genova@motolead.it', 'Moto Service 2', 'MOTO SERVICE 2 DI DAVIDE GIORGIANNI SAS', 'selezionato', 'Via Archimede, 149-151 R', 16142::numeric, 'Genova', 'GE', 'Liguria', '3477138974'),
    ('c0ffe100-0010-4000-8000-000000000005'::uuid, 'scooterpoint.genova@motolead.it', 'Scooter Point', 'SCOOTER POINT', 'selezionato', 'Via L. Montaldo, 121/123 RR', 16137::numeric, 'Genova', 'GE', 'Liguria', '010 816374'),
    ('c0ffe100-0010-4000-8000-000000000006'::uuid, 'tecnamoto.genova@motolead.it', 'Tecno Moto', 'TECNO MOTO SNC', 'selezionato', 'C.so A. De Stefanis, 189/201 R', 16139::numeric, 'Genova', 'GE', 'Liguria', '010 8394156'),
    ('c0ffe100-0010-4000-8000-000000000007'::uuid, 'fourstroke.genova@motolead.it', 'Fourstroke Racing', 'FOURSTROKE RACING DI DIEGO BARBATO', 'selezionato', 'Via Donghi, 142 R', 16132::numeric, 'Genova', 'GE', 'Liguria', '010 355355'),
    ('c0ffe100-0010-4000-8000-000000000008'::uuid, 'motomao.genova@motolead.it', 'Motomao', 'MOTOMAO DI MORALES MAURIZIO', 'selezionato', 'Corso Magellano, 15/17/19 R', 16149::numeric, 'Genova', 'GE', 'Liguria', '010 415310'),
    ('c0ffe100-0010-4000-8000-000000000009'::uuid, 'ideamoto.genova@motolead.it', 'Ideamoto', 'IDEAMOTO SAS DI CABELLA ALESSANDRO', 'selezionato', 'Via Lagustena, 61', 16131::numeric, 'Genova', 'GE', 'Liguria', '010 3993140'),
    ('c0ffe100-0010-4000-8000-00000000000a'::uuid, 'gemotors.genova@motolead.it', 'GE Motors', 'GE MOTORS SRL', 'selezionato', 'Via Walter Fillak, 154 D', 16151::numeric, 'Genova', 'GE', 'Liguria', '010 8078868')
  ) AS t(id, email, nome, ragione_sociale, tipo_concessionario, via, cap, citta, provincia, regione, telefono)
)
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  recovery_sent_at,
  last_sign_in_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token,
  is_sso_user,
  is_anonymous
)
SELECT
  inst.instance_id,
  s.id,
  'authenticated',
  'authenticated',
  s.email,
  extensions.crypt('Judin6lt#123', extensions.gen_salt('bf')),
  now(),
  now(),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  now(),
  now(),
  '',
  '',
  '',
  '',
  false,
  false
FROM inst CROSS JOIN src s
WHERE inst.instance_id IS NOT NULL;

INSERT INTO auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  s.id,
  jsonb_build_object('sub', s.id::text, 'email', s.email),
  'email',
  s.id::text,
  now(),
  now(),
  now()
FROM (VALUES
  ('c0ffe100-0010-4000-8000-000000000001'::uuid, 'janua.maddaloni@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000002'::uuid, 'janua.marconi@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000003'::uuid, 'qracer.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000004'::uuid, 'motoservice2.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000005'::uuid, 'scooterpoint.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000006'::uuid, 'tecnamoto.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000007'::uuid, 'fourstroke.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000008'::uuid, 'motomao.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000009'::uuid, 'ideamoto.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-00000000000a'::uuid, 'gemotors.genova@motolead.it')
) AS s(id, email);

INSERT INTO public.concessionari (
  id,
  user_id,
  nome,
  email,
  citta,
  provincia,
  via,
  cap,
  status,
  ragione_sociale,
  telefono,
  prefisso_telefono,
  tipo_concessionario,
  marche_ufficiali,
  numero_civico,
  regione
)
SELECT
  s.id,
  s.id,
  s.nome,
  s.email,
  s.citta,
  s.provincia,
  s.via,
  s.cap,
  'active',
  s.ragione_sociale,
  s.telefono,
  '010',
  s.tipo_concessionario,
  '["Honda"]'::jsonb,
  NULL::text,
  s.regione
FROM (VALUES
  ('c0ffe100-0010-4000-8000-000000000001'::uuid, 'janua.maddaloni@motolead.it', 'Janua Service', 'JANUA SERVICE SRL', 'ufficiale', 'Maddaloni, 9-17', 16129::numeric, 'Genova', 'GE', 'Liguria', '010 312588'),
  ('c0ffe100-0010-4000-8000-000000000002'::uuid, 'janua.marconi@motolead.it', 'Janua Service Marconi', 'JANUA SERVICE SRL', 'ufficiale', 'Corso Guglielmo Marconi, 38/40R', 16126::numeric, 'Genova', 'GE', 'Liguria', '010 5530255'),
  ('c0ffe100-0010-4000-8000-000000000003'::uuid, 'qracer.genova@motolead.it', 'Qracer', 'QRACER SRL', 'ufficiale', 'Corso Europa, 169/195', 16132::numeric, 'Genova', 'GE', 'Liguria', '010 322432'),
  ('c0ffe100-0010-4000-8000-000000000004'::uuid, 'motoservice2.genova@motolead.it', 'Moto Service 2', 'MOTO SERVICE 2 DI DAVIDE GIORGIANNI SAS', 'selezionato', 'Via Archimede, 149-151 R', 16142::numeric, 'Genova', 'GE', 'Liguria', '3477138974'),
  ('c0ffe100-0010-4000-8000-000000000005'::uuid, 'scooterpoint.genova@motolead.it', 'Scooter Point', 'SCOOTER POINT', 'selezionato', 'Via L. Montaldo, 121/123 RR', 16137::numeric, 'Genova', 'GE', 'Liguria', '010 816374'),
  ('c0ffe100-0010-4000-8000-000000000006'::uuid, 'tecnamoto.genova@motolead.it', 'Tecno Moto', 'TECNO MOTO SNC', 'selezionato', 'C.so A. De Stefanis, 189/201 R', 16139::numeric, 'Genova', 'GE', 'Liguria', '010 8394156'),
  ('c0ffe100-0010-4000-8000-000000000007'::uuid, 'fourstroke.genova@motolead.it', 'Fourstroke Racing', 'FOURSTROKE RACING DI DIEGO BARBATO', 'selezionato', 'Via Donghi, 142 R', 16132::numeric, 'Genova', 'GE', 'Liguria', '010 355355'),
  ('c0ffe100-0010-4000-8000-000000000008'::uuid, 'motomao.genova@motolead.it', 'Motomao', 'MOTOMAO DI MORALES MAURIZIO', 'selezionato', 'Corso Magellano, 15/17/19 R', 16149::numeric, 'Genova', 'GE', 'Liguria', '010 415310'),
  ('c0ffe100-0010-4000-8000-000000000009'::uuid, 'ideamoto.genova@motolead.it', 'Ideamoto', 'IDEAMOTO SAS DI CABELLA ALESSANDRO', 'selezionato', 'Via Lagustena, 61', 16131::numeric, 'Genova', 'GE', 'Liguria', '010 3993140'),
  ('c0ffe100-0010-4000-8000-00000000000a'::uuid, 'gemotors.genova@motolead.it', 'GE Motors', 'GE MOTORS SRL', 'selezionato', 'Via Walter Fillak, 154 D', 16151::numeric, 'Genova', 'GE', 'Liguria', '010 8078868')
) AS s(id, email, nome, ragione_sociale, tipo_concessionario, via, cap, citta, provincia, regione, telefono);

INSERT INTO public.utenti (id, nome, email, user_type)
SELECT s.id, s.nome, s.email, 'concessionario'
FROM (VALUES
  ('c0ffe100-0010-4000-8000-000000000001'::uuid, 'Janua Service', 'janua.maddaloni@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000002'::uuid, 'Janua Service Marconi', 'janua.marconi@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000003'::uuid, 'Qracer', 'qracer.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000004'::uuid, 'Moto Service 2', 'motoservice2.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000005'::uuid, 'Scooter Point', 'scooterpoint.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000006'::uuid, 'Tecno Moto', 'tecnamoto.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000007'::uuid, 'Fourstroke Racing', 'fourstroke.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000008'::uuid, 'Motomao', 'motomao.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-000000000009'::uuid, 'Ideamoto', 'ideamoto.genova@motolead.it'),
  ('c0ffe100-0010-4000-8000-00000000000a'::uuid, 'GE Motors', 'gemotors.genova@motolead.it')
) AS s(id, nome, email);

COMMIT;
