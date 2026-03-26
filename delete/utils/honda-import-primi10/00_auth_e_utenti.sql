-- =============================================================================
-- Account login: auth.users + auth.identities + public.utenti
-- Esegui PRIMA degli import CSV 01–03 (stessi id dei concessionari).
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
)
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token,
  is_sso_user, is_anonymous
)
SELECT
  inst.instance_id,
  s.id::uuid,
  'authenticated',
  'authenticated',
  s.email,
  extensions.crypt('Judin6lt#123', extensions.gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  now(), now(),
  '', '', '', '',
  false, false
FROM (VALUES
  ('71a0baf2-4773-4d59-a6ed-93e05b5e2c52'::uuid, '06bike@hondaitalia.com'),
  ('b8c4d716-41fe-4acc-a7ab-8ecd7a0d3752'::uuid, '2mmotorbike@hondaitalia.com'),
  ('f4cec553-7b26-45fa-9fdf-eadcf484535f'::uuid, '3motors@hondaitalia.com'),
  ('d1f17c44-feda-4ed3-bfbf-4a70a1c23730'::uuid, 'aeffemotor@hondaitalia.com'),
  ('36bc5094-51d4-4db1-a6a1-98f1425a0cb5'::uuid, 'albamoto@hondaitalia.com'),
  ('6a39bea7-6450-4fda-830c-491d8de7631b'::uuid, 'allmotors@hondaitalia.com'),
  ('79acecf9-ee1e-40c0-8516-215d5ce6b4ef'::uuid, 'amalficoast@hondaitalia.com'),
  ('c24b275d-f782-48ad-9b40-83704c243ab1'::uuid, 'centroricambiamato@hondaitalia.com'),
  ('6052fcd9-6ec0-4b5b-aa2f-b2b8515445fd'::uuid, 'ambromoto@hondaitalia.com'),
  ('aec0ca97-ebb7-44c1-893b-e1d9a7a4c739'::uuid, 'andala@hondaitalia.com')
) AS s(id, email)
CROSS JOIN inst
WHERE inst.instance_id IS NOT NULL;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT gen_random_uuid(), s.id::uuid, jsonb_build_object('sub', s.id::text, 'email', s.email),
  'email', s.id::text, now(), now(), now()
FROM (VALUES
  ('71a0baf2-4773-4d59-a6ed-93e05b5e2c52'::uuid, '06bike@hondaitalia.com'),
  ('b8c4d716-41fe-4acc-a7ab-8ecd7a0d3752'::uuid, '2mmotorbike@hondaitalia.com'),
  ('f4cec553-7b26-45fa-9fdf-eadcf484535f'::uuid, '3motors@hondaitalia.com'),
  ('d1f17c44-feda-4ed3-bfbf-4a70a1c23730'::uuid, 'aeffemotor@hondaitalia.com'),
  ('36bc5094-51d4-4db1-a6a1-98f1425a0cb5'::uuid, 'albamoto@hondaitalia.com'),
  ('6a39bea7-6450-4fda-830c-491d8de7631b'::uuid, 'allmotors@hondaitalia.com'),
  ('79acecf9-ee1e-40c0-8516-215d5ce6b4ef'::uuid, 'amalficoast@hondaitalia.com'),
  ('c24b275d-f782-48ad-9b40-83704c243ab1'::uuid, 'centroricambiamato@hondaitalia.com'),
  ('6052fcd9-6ec0-4b5b-aa2f-b2b8515445fd'::uuid, 'ambromoto@hondaitalia.com'),
  ('aec0ca97-ebb7-44c1-893b-e1d9a7a4c739'::uuid, 'andala@hondaitalia.com')
) AS s(id, email);

INSERT INTO public.utenti (id, nome, email, user_type)
SELECT s.id::uuid, s.nome, s.email, 'concessionario'
FROM (VALUES
  ('71a0baf2-4773-4d59-a6ed-93e05b5e2c52'::uuid, '06 BIKE SRL', '06bike@hondaitalia.com'),
  ('b8c4d716-41fe-4acc-a7ab-8ecd7a0d3752'::uuid, '2M MOTORBIKE SERVICE SAS', '2mmotorbike@hondaitalia.com'),
  ('f4cec553-7b26-45fa-9fdf-eadcf484535f'::uuid, '3 MOTORS POINT SNC', '3motors@hondaitalia.com'),
  ('d1f17c44-feda-4ed3-bfbf-4a70a1c23730'::uuid, 'AEFFE MOTOR SRL', 'aeffemotor@hondaitalia.com'),
  ('36bc5094-51d4-4db1-a6a1-98f1425a0cb5'::uuid, 'ALBA MOTO SRL', 'albamoto@hondaitalia.com'),
  ('6a39bea7-6450-4fda-830c-491d8de7631b'::uuid, 'ALL MOTORS DI MAUGERI ANDREA', 'allmotors@hondaitalia.com'),
  ('79acecf9-ee1e-40c0-8516-215d5ce6b4ef'::uuid, 'AMALFI COAST MOTORCYCLE SNC', 'amalficoast@hondaitalia.com'),
  ('c24b275d-f782-48ad-9b40-83704c243ab1'::uuid, 'AMATO MOTO', 'centroricambiamato@hondaitalia.com'),
  ('6052fcd9-6ec0-4b5b-aa2f-b2b8515445fd'::uuid, 'AMBROMOTO SAS', 'ambromoto@hondaitalia.com'),
  ('aec0ca97-ebb7-44c1-893b-e1d9a7a4c739'::uuid, 'ANDALA MOTORS SRL', 'andala@hondaitalia.com')
) AS s(id, nome, email);

COMMIT;
