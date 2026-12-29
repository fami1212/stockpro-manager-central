import { supabase } from '@/integrations/supabase/client';
import { invoiceLogoBelongsToUser, invoiceLogoObjectPath } from './invoiceLogoPath';

export async function resolveInvoiceLogoUrl(
  storedValue: string | null | undefined,
): Promise<string | null> {
  const objectPath = invoiceLogoObjectPath(storedValue, import.meta.env.VITE_SUPABASE_URL);
  if (!objectPath) return null;

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || !invoiceLogoBelongsToUser(objectPath, user.id)) return null;

  const { data, error } = await supabase.storage
    .from('invoice-logos')
    .createSignedUrl(objectPath, 10 * 60);

  return error ? null : data.signedUrl;
}