import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { type Snapshot } from './report';
import { type Vehicle } from './vehicle';

// Use a shared deployment secret across workers. An ephemeral fallback suffices for a single local server.
const local = globalThis as typeof globalThis & { reportKey?: Buffer };
const key = process.env.REPORT_SECRET || (local.reportKey ??= randomBytes(32));
function sign(body: string) {
  return createHmac('sha256', key)
    .update('vehicle-report-v1:' + body)
    .digest();
}
export function issueReport(vehicle: Vehicle): Snapshot {
  const checked = new Date().toISOString();
  const body = Buffer.from(JSON.stringify({ vehicle, checked })).toString('base64url');
  return { vehicle, checked, ticket: body + '.' + sign(body).toString('base64url') };
}
export function verifyReport(ticket: string): Snapshot | null {
  const parts = ticket.split('.');
  if (parts.length !== 2 || !/^[\w-]{43}$/.test(parts[1])) return null;
  const mac = Buffer.from(parts[1], 'base64url');
  if (mac.length !== 32 || !timingSafeEqual(mac, sign(parts[0]))) return null;
  const snapshot = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as Snapshot;
  const elapsed = Date.now() - Date.parse(snapshot.checked);
  return elapsed >= 0 && elapsed < 3600000 ? snapshot : null;
}
