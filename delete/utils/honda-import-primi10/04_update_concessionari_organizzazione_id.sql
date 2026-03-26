-- Esegui DOPO import CSV 01–03. Collega concessionari.organizzazione_id.
BEGIN;
UPDATE public.concessionari SET organizzazione_id = 'd0bae9f3-c2ba-4f53-bd57-a427c2479a62'::uuid, updated_at = now() WHERE id = '71a0baf2-4773-4d59-a6ed-93e05b5e2c52'::uuid AND organizzazione_id IS NULL;
UPDATE public.concessionari SET organizzazione_id = '2a92d888-5be7-4f1f-8395-e145a0520bfc'::uuid, updated_at = now() WHERE id = 'b8c4d716-41fe-4acc-a7ab-8ecd7a0d3752'::uuid AND organizzazione_id IS NULL;
UPDATE public.concessionari SET organizzazione_id = '4ec965c0-9fd0-483e-bb18-78a7bbb9dc95'::uuid, updated_at = now() WHERE id = 'f4cec553-7b26-45fa-9fdf-eadcf484535f'::uuid AND organizzazione_id IS NULL;
UPDATE public.concessionari SET organizzazione_id = '8950bf48-b7d9-478f-8aaf-96b316446f4b'::uuid, updated_at = now() WHERE id = 'd1f17c44-feda-4ed3-bfbf-4a70a1c23730'::uuid AND organizzazione_id IS NULL;
UPDATE public.concessionari SET organizzazione_id = '5f0a2da8-57b8-4ee8-a725-aec0fdf72141'::uuid, updated_at = now() WHERE id = '36bc5094-51d4-4db1-a6a1-98f1425a0cb5'::uuid AND organizzazione_id IS NULL;
UPDATE public.concessionari SET organizzazione_id = '4e493fd0-a6cc-47e8-abe5-30c20e668fb6'::uuid, updated_at = now() WHERE id = '6a39bea7-6450-4fda-830c-491d8de7631b'::uuid AND organizzazione_id IS NULL;
UPDATE public.concessionari SET organizzazione_id = '0528e16c-6838-42b9-b02e-c69e08c6ad1f'::uuid, updated_at = now() WHERE id = '79acecf9-ee1e-40c0-8516-215d5ce6b4ef'::uuid AND organizzazione_id IS NULL;
UPDATE public.concessionari SET organizzazione_id = 'aa748e2c-c68d-4411-9318-1cb587f8738c'::uuid, updated_at = now() WHERE id = 'c24b275d-f782-48ad-9b40-83704c243ab1'::uuid AND organizzazione_id IS NULL;
UPDATE public.concessionari SET organizzazione_id = 'f2131eb8-532b-4b71-8e1b-1f1ee8d90fe2'::uuid, updated_at = now() WHERE id = '6052fcd9-6ec0-4b5b-aa2f-b2b8515445fd'::uuid AND organizzazione_id IS NULL;
UPDATE public.concessionari SET organizzazione_id = '47c3981b-9a60-4073-be2e-4ada3fbd5b10'::uuid, updated_at = now() WHERE id = 'aec0ca97-ebb7-44c1-893b-e1d9a7a4c739'::uuid AND organizzazione_id IS NULL;
COMMIT;
