import { describe, expect, test } from 'bun:test';
import { invoiceLogoBelongsToUser, invoiceLogoObjectPath } from './invoiceLogoPath';

const supabaseUrl = 'https://project.supabase.co';

describe('private invoice logo paths', () => {
  test('converts an existing project public URL to its private object path', () => {
    expect(invoiceLogoObjectPath(
      'https://project.supabase.co/storage/v1/object/public/invoice-logos/user-1/logo.png',
      supabaseUrl,
    )).toBe('user-1/logo.png');
  });

  test('rejects URLs from a different host and invalid object paths', () => {
    expect(invoiceLogoObjectPath(
      'https://other.example/storage/v1/object/public/invoice-logos/user-1/logo.png',
      supabaseUrl,
    )).toBeNull();
    expect(invoiceLogoObjectPath('user-1/../other/logo.png', supabaseUrl)).toBeNull();
  });

  test('allows signing only for the owner folder', () => {
    expect(invoiceLogoBelongsToUser('user-1/logo.png', 'user-1')).toBe(true);
    expect(invoiceLogoBelongsToUser('user-2/logo.png', 'user-1')).toBe(false);
  });
});