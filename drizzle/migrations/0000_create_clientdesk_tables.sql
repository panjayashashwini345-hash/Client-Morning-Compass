CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact text
);

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  due_date date,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
  source_text text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  amount_inr numeric(12, 2) NOT NULL CHECK (amount_inr > 0),
  due_date date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'received'))
);

CREATE INDEX tasks_client_id_idx ON public.tasks (client_id);
CREATE INDEX tasks_status_due_date_idx ON public.tasks (status, due_date);
CREATE INDEX payments_client_id_idx ON public.payments (client_id);
CREATE INDEX payments_status_due_date_idx ON public.payments (status, due_date);

GRANT SELECT ON public.clients TO anon, authenticated;
GRANT SELECT, INSERT ON public.tasks, public.payments TO anon, authenticated;
GRANT UPDATE (status) ON public.tasks, public.payments TO anon, authenticated;
GRANT ALL ON public.clients, public.tasks, public.payments TO service_role;

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Shared workspace can read clients" ON public.clients FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Shared workspace can read tasks" ON public.tasks FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Shared workspace can add tasks" ON public.tasks FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Shared workspace can update task status" ON public.tasks FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Shared workspace can read payments" ON public.payments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Shared workspace can add payments" ON public.payments FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Shared workspace can update payment status" ON public.payments FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

INSERT INTO public.clients (id, name, contact) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Saffron Bakery', 'Meera Iyer · +91 98450 11223'),
  ('00000000-0000-4000-8000-000000000002', 'Kaveri Yoga Studio', 'Arjun Rao · arjun@kaveriyoga.example'),
  ('00000000-0000-4000-8000-000000000003', 'Northline Logistics', 'Priya Nair · +91 99000 44556');

INSERT INTO public.tasks (client_id, title, due_date, priority, status, source_text) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Fix the mobile header overlapping the logo', (now() AT TIME ZONE 'Asia/Kolkata')::date, 'high', 'open', 'The header is covering our logo on phones, can you fix it today?'),
  ('00000000-0000-4000-8000-000000000002', 'Send the class schedule page for review', (now() AT TIME ZONE 'Asia/Kolkata')::date, 'medium', 'open', NULL),
  ('00000000-0000-4000-8000-000000000003', 'Repair the broken contact form', (now() AT TIME ZONE 'Asia/Kolkata')::date - 3, 'high', 'open', 'Enquiries from the contact form are not reaching us since last week.'),
  ('00000000-0000-4000-8000-000000000001', 'Replace the festive banner on the home page', (now() AT TIME ZONE 'Asia/Kolkata')::date - 1, 'medium', 'open', NULL),
  ('00000000-0000-4000-8000-000000000002', 'Add the new instructor profiles', (now() AT TIME ZONE 'Asia/Kolkata')::date + 1, 'medium', 'open', NULL),
  ('00000000-0000-4000-8000-000000000003', 'Set up the shipment tracking page', (now() AT TIME ZONE 'Asia/Kolkata')::date + 3, 'high', 'open', NULL),
  ('00000000-0000-4000-8000-000000000001', 'Update the menu prices for January', (now() AT TIME ZONE 'Asia/Kolkata')::date + 5, 'low', 'open', NULL),
  ('00000000-0000-4000-8000-000000000002', 'Connect the booking form to their calendar', (now() AT TIME ZONE 'Asia/Kolkata')::date + 7, 'medium', 'open', NULL),
  ('00000000-0000-4000-8000-000000000003', 'Collect testimonials for the About page', NULL, 'low', 'open', NULL),
  ('00000000-0000-4000-8000-000000000001', 'Renew the domain name', (now() AT TIME ZONE 'Asia/Kolkata')::date - 2, 'high', 'done', NULL);

INSERT INTO public.payments (client_id, amount_inr, due_date, status) VALUES
  ('00000000-0000-4000-8000-000000000003', 45000, (now() AT TIME ZONE 'Asia/Kolkata')::date - 6, 'pending'),
  ('00000000-0000-4000-8000-000000000002', 18000, (now() AT TIME ZONE 'Asia/Kolkata')::date + 4, 'pending');