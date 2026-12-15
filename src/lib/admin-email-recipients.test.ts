// @ts-expect-error bun test runtime module
import { describe, expect, it } from 'bun:test';
import { z } from 'zod';
import { explicitRecipients } from '../../supabase/functions/admin-send-email/recipients';

const parse = (emails: string) => explicitRecipients(emails, (email) => z.string().email().safeParse(email).success);

describe('explicit admin email recipients', () => {
  it('preserves the entered recipient when a reply contact is unavailable', () => {
    expect(parse(' Reader@example.com ').recipients).toEqual(['reader@example.com']);
  });
  it('validates every address before a stale-contact fallback can send', () => {
    expect(parse('reader@example.com;not-an-email').invalid).toEqual(['not-an-email']);
  });
  it('does not invent a recipient when no explicit address is supplied', () => {
    expect(parse(' ').recipients).toEqual([]);
  });
  it('sends one copy per normalized address', () => {
    expect(parse('reader@example.com, READER@example.com\nother@example.com').recipients)
      .toEqual(['reader@example.com', 'other@example.com']);
  });
});