DROP POLICY IF EXISTS "Authenticated users can read role permissions" ON public.role_permissions;
CREATE POLICY "Users can read permissions for their role"
ON public.role_permissions
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = role_permissions.role
  )
);

DROP POLICY IF EXISTS "Authenticated users can read module permissions" ON public.module_permissions;
CREATE POLICY "Users can read module permissions for their role"
ON public.module_permissions
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role::text = module_permissions.role
  )
);

DROP POLICY IF EXISTS "Invoice logos are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can read invoice-logos" ON storage.objects;
CREATE POLICY "Owners can read their invoice logos"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'invoice-logos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);