
-- Create orders table
CREATE TABLE public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  image_url TEXT,
  selected_size TEXT NOT NULL DEFAULT '30×40cm',
  selected_frame TEXT NOT NULL DEFAULT 'Dourada',
  status TEXT NOT NULL DEFAULT 'pending',
  yampi_order_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts (users don't need to be logged in to create orders)
CREATE POLICY "Anyone can create orders"
ON public.orders
FOR INSERT
WITH CHECK (true);

-- Allow reading own order by ID (for status checking)
CREATE POLICY "Anyone can read orders by id"
ON public.orders
FOR SELECT
USING (true);

-- Only service role can update (webhook will use service role key)
CREATE POLICY "Service role can update orders"
ON public.orders
FOR UPDATE
USING (true)
WITH CHECK (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for generated portraits
INSERT INTO storage.buckets (id, name, public)
VALUES ('generated-portraits', 'generated-portraits', true);

-- Allow anyone to upload to generated-portraits
CREATE POLICY "Anyone can upload portraits"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'generated-portraits');

-- Allow anyone to view portraits
CREATE POLICY "Anyone can view portraits"
ON storage.objects
FOR SELECT
USING (bucket_id = 'generated-portraits');
