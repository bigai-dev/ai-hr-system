import { ZodError } from 'zod';
import { UnauthorizedError } from '@/lib/auth';
import { log } from '@/lib/log';

/**
 * On the live site, an error thrown inside a save action reaches the browser
 * as a vague generic message. So save actions RETURN their outcome instead:
 * `{ ok: true, ... }` or `{ ok: false, error: "plain reason" }`.
 */
export type ActionFail = { ok: false; error: string };
export type ActionResult<T = object> = ({ ok: true } & T) | ActionFail;

/** A problem the person can fix themselves; its message is safe to show. */
export class UserError extends Error {}

function fieldLabel(path: PropertyKey[]): string {
  const raw = String(path[0] ?? '').replace(/_/g, ' ').trim();
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : 'This field';
}

function zodMessage(e: ZodError): string {
  const issue = e.issues[0];
  if (!issue) return 'Please check the form and try again.';
  const label = fieldLabel(issue.path);
  if (issue.code === 'too_small') {
    return issue.origin === 'string' ? `${label} is required.` : `${label} is too small.`;
  }
  if (issue.code === 'too_big') {
    return issue.origin === 'string' ? `${label} is too long.` : `${label} is too large.`;
  }
  if (issue.code === 'invalid_format') return `${label} doesn't look right. Please check it.`;
  return `${label}: please check this and try again.`;
}

/** Turn anything thrown inside a save action into a message for the screen. */
export function toFail(e: unknown, action: string): ActionFail {
  // Not signed in: let the normal sign-in handling deal with it.
  if (e instanceof UnauthorizedError) throw e;
  if (e instanceof UserError) return { ok: false, error: e.message };
  if (e instanceof ZodError) return { ok: false, error: zodMessage(e) };
  log.error('action_failed', { action, error: e instanceof Error ? e.message : 'unknown' });
  return { ok: false, error: `Sorry, we couldn't ${action}. Please try again.` };
}
