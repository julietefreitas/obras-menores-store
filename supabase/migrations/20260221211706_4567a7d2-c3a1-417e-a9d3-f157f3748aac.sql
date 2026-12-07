
-- Rename existing columns to match new schema
ALTER TABLE public.orders RENAME COLUMN selected_size TO size;
ALTER TABLE public.orders RENAME COLUMN selected_frame TO frame_color;

-- Change status default from 'pending' to 'created'
ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'created';

-- Update existing 'pending' orders to 'created'
UPDATE public.orders SET status = 'created' WHERE status = 'pending';

-- Make image_url NOT NULL (set default for any nulls first)
UPDATE public.orders SET image_url = '' WHERE image_url IS NULL;
ALTER TABLE public.orders ALTER COLUMN image_url SET NOT NULL;

-- Add new columns
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'yampi';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS amount numeric;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS checkout_url text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS token_reference text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS yampi_payment_id text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS yampi_last_event text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS yampi_payload jsonb;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS yampi_webhook_raw jsonb;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_phone text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;

-- Drop existing RLS policies
DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can read orders by id" ON public.orders;
DROP POLICY IF EXISTS "Service role can update orders" ON public.orders;

-- New RLS policies
-- Public INSERT (anyone can create orders from the frontend)
CREATE POLICY "Anyone can create orders"
  ON public.orders FOR INSERT
  WITH CHECK (true);

-- SELECT only via service_role (no public reads)
CREATE POLICY "Service role can read orders"
  ON public.orders FOR SELECT
  USING (false);

-- UPDATE only via service_role
CREATE POLICY "Service role can update orders"
  ON public.orders FOR UPDATE
  USING (false)
  WITH CHECK (false);

-- Create trigger for updated_at if not exists
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS update_orders_updated_at ON public.orders;
CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
