ALTER TABLE public.tasks ADD COLUMN completed_on date;
ALTER TABLE public.payments ADD COLUMN received_on date;

COMMENT ON COLUMN public.tasks.completed_on IS 'Work-day date (India time) the task was marked done';
COMMENT ON COLUMN public.payments.received_on IS 'Work-day date (India time) the payment was marked received';

UPDATE public.tasks SET completed_on = (now() AT TIME ZONE 'Asia/Kolkata')::date WHERE status = 'done' AND completed_on IS NULL;
UPDATE public.payments SET received_on = (now() AT TIME ZONE 'Asia/Kolkata')::date WHERE status = 'received' AND received_on IS NULL;

CREATE INDEX tasks_completed_on_idx ON public.tasks (completed_on) WHERE status = 'done';
CREATE INDEX payments_received_on_idx ON public.payments (received_on) WHERE status = 'received';