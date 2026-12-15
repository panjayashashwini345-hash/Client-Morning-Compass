ALTER TABLE public.clients
  ADD COLUMN business_type text CHECK (business_type IN ('restaurant_cafe','real_estate','clinic_wellness','retail_shop','photography_media','education','other')),
  ADD COLUMN contact_person text,
  ADD COLUMN whatsapp text CHECK (whatsapp ~ '^[6-9][0-9]{9}$'),
  ADD COLUMN email text,
  ADD COLUMN project_name text,
  ADD COLUMN project_value_inr numeric(12,2) CHECK (project_value_inr >= 0),
  ADD COLUMN notes text,
  ADD COLUMN is_demo boolean NOT NULL DEFAULT false;

UPDATE public.clients SET contact_person = contact, is_demo = true;
COMMENT ON COLUMN public.clients.contact IS 'DEPRECATED: replaced by contact_person, whatsapp and email';

ALTER TABLE public.tasks
  ADD COLUMN notes text,
  ADD COLUMN is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.tasks DROP CONSTRAINT tasks_status_check;
ALTER TABLE public.tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('open','doing','done'));
UPDATE public.tasks SET is_demo = true;

ALTER TABLE public.payments
  ADD COLUMN payment_type text CHECK (payment_type IN ('advance','milestone','final','maintenance')),
  ADD COLUMN is_demo boolean NOT NULL DEFAULT false;
UPDATE public.payments SET is_demo = true;

CREATE INDEX clients_is_demo_idx ON public.clients (is_demo) WHERE is_demo;
CREATE INDEX tasks_is_demo_idx ON public.tasks (is_demo) WHERE is_demo;
CREATE INDEX payments_is_demo_idx ON public.payments (is_demo) WHERE is_demo;

CREATE TABLE public.workspace_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  owner_name text NOT NULL CHECK (char_length(owner_name) BETWEEN 1 AND 60),
  agency_name text NOT NULL CHECK (char_length(agency_name) BETWEEN 1 AND 80),
  demo_mode boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.workspace_settings TO service_role;
ALTER TABLE public.workspace_settings ENABLE ROW LEVEL SECURITY;