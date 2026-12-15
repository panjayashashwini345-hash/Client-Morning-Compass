DROP POLICY "Shared workspace can read clients" ON public.clients;
DROP POLICY "Shared workspace can read tasks" ON public.tasks;
DROP POLICY "Shared workspace can add tasks" ON public.tasks;
DROP POLICY "Shared workspace can update task status" ON public.tasks;
DROP POLICY "Shared workspace can read payments" ON public.payments;
DROP POLICY "Shared workspace can add payments" ON public.payments;
DROP POLICY "Shared workspace can update payment status" ON public.payments;

REVOKE ALL ON public.clients, public.tasks, public.payments FROM anon, authenticated;