export function invoiceLogoObjectPath(
  storedValue: string | null | undefined,
  supabaseUrl: string,
): string | null {
  if (!storedValue?.trim()) return null;

  let objectPath = storedValue.trim();
  if (/^https?:\/\//i.test(objectPath)) {
    try {
      const url = new URL(objectPath);
      if (url.origin !== new URL(supabaseUrl).origin) return null;
      const match = url.pathname.match(
        /^\/storage\/v1\/object\/(?:public|authenticated|sign)\/invoice-logos\/(.+)$/,
      );
      if (!match) return null;
      objectPath = match[1];
    } catch {
      return null;
    }
  }

  try {
    objectPath = decodeURIComponent(objectPath);
  } catch {
    return null;
  }

  const segments = objectPath.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..')) return null;
  return objectPath;
}

export function invoiceLogoBelongsToUser(objectPath: string, userId: string): boolean {
  return objectPath.startsWith(`${userId}/`);
}