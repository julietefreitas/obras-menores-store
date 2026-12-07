
-- 1) Tighten analytics_events INSERT policy
DROP POLICY IF EXISTS "Anyone can insert events" ON public.analytics_events;
CREATE POLICY "Anyone can insert valid events"
ON public.analytics_events
FOR INSERT
TO anon, authenticated
WITH CHECK (
  event_name IS NOT NULL
  AND length(event_name) BETWEEN 1 AND 100
  AND (metadata IS NULL OR pg_column_size(metadata) < 8192)
);

-- 2) Orders: explicitly deny INSERT/DELETE for non-service roles
DROP POLICY IF EXISTS "Deny insert orders" ON public.orders;
CREATE POLICY "Deny insert orders"
ON public.orders
FOR INSERT
TO anon, authenticated
WITH CHECK (false);

DROP POLICY IF EXISTS "Deny delete orders" ON public.orders;
CREATE POLICY "Deny delete orders"
ON public.orders
FOR DELETE
TO anon, authenticated
USING (false);

-- 3) Storage policies (RLS is already enabled on storage.objects by default)
DROP POLICY IF EXISTS "Public read generated-portraits" ON storage.objects;
CREATE POLICY "Public read generated-portraits"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'generated-portraits');

DROP POLICY IF EXISTS "Deny client uploads" ON storage.objects;
CREATE POLICY "Deny client uploads"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (false);

DROP POLICY IF EXISTS "Deny client updates" ON storage.objects;
CREATE POLICY "Deny client updates"
ON storage.objects
FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Deny client deletes" ON storage.objects;
CREATE POLICY "Deny client deletes"
ON storage.objects
FOR DELETE
TO anon, authenticated
USING (false);
