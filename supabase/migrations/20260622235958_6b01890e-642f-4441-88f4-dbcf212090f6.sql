-- Orders: remove permissive public INSERT (edge function uses service role and bypasses RLS)
DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;

-- Storage: remove permissive public SELECT (prevents listing; public URLs still served)
DROP POLICY IF EXISTS "Anyone can view portraits" ON storage.objects;

-- Storage: remove permissive public INSERT (edge functions use service role)
DROP POLICY IF EXISTS "Anyone can upload portraits" ON storage.objects;