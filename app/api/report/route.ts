import { createHash } from 'node:crypto';
import { appendFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { normalise, sample } from '@/lib/vehicle';
import { plateOnly, type Snapshot } from '@/lib/report';
import { verifyReport } from '@/lib/tickets';
import { createPDF } from '@/lib/pdf';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };
const json = (data: object, status = 200) => Response.json(data, { status, headers });
function available() {
  const email = Boolean(process.env.RESEND_API_KEY && process.env.REPORT_FROM);
  return { email, marketing: email && isAbsolute(process.env.MARKETING_REQUESTS_FILE || '') };
}
export function GET() {
  return json(available());
}

const recent: number[] = [];
const recipients = new Map<string, number>();
function throttle(address?: string) {
  const now = Date.now();
  while (recent.length && recent[0] <= now - 60000) recent.shift();
  if (recent.length >= 60) return true;
  recent.push(now);
  if (!address) return false;
  for (const [hash, until] of recipients) if (until <= now) recipients.delete(hash);
  const hash = createHash('sha256').update(address.toLowerCase()).digest('hex');
  if (recipients.size >= 10 || recipients.has(hash)) return true;
  recipients.set(hash, now + 60000);
  return false;
}
async function body(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw Error();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 524288) {
      await reader.cancel();
      throw RangeError();
    }
    chunks.push(value);
  }
  const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error();
  return value as Record<string, unknown>;
}
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return json({ error: 'forbidden' }, 403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return json({ error: 'invalid' }, 415);
  let data: Record<string, unknown>;
  try {
    data = await body(request);
  } catch (e) {
    return json({ error: 'invalid' }, e instanceof RangeError ? 413 : 400);
  }
  const { method } = data;
  if (method !== 'download' && method !== 'email') return json({ error: 'invalid' }, 400);
  let snapshot: Snapshot;
  if (data.sample === true) snapshot = { vehicle: sample, checked: new Date().toISOString() };
  else if (typeof data.ticket === 'string') {
    const verified = verifyReport(data.ticket);
    if (!verified) return json({ error: 'expired' }, 410);
    snapshot = verified;
  } else {
    const reg = normalise(data.registration);
    if (!reg) return json({ error: 'invalid' }, 400);
    snapshot = plateOnly(reg, 'unavailable');
  }
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const settings = available();
  if (method === 'email') {
    if (
      email.length > 254 ||
      !/^[a-z0-9_+%-]+(?:\.[a-z0-9_+%-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/i.test(email)
    )
      return json({ error: 'invalid' }, 400);
    if (!settings.email) return json({ error: 'offline' }, 503);
  }
  if (throttle(method === 'email' ? email : undefined)) return json({ error: 'busy' }, 429);
  try {
    const bytes = await createPDF(snapshot);
    const filename = 'RunTheReg-' + snapshot.vehicle.registration + '.pdf';
    if (method === 'download')
      return new Response(new Uint8Array(bytes), {
        headers: {
          ...headers,
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="' + filename + '"',
        },
      });
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.REPORT_FROM,
        to: [email],
        subject: snapshot.vehicle.sample
          ? 'Your RunTheReg sample PDF'
          : snapshot.reason
            ? 'Your RunTheReg plate information'
            : 'Your RunTheReg vehicle report',
        text:
          'Here is the PDF requested on RunTheReg.' +
          (snapshot.vehicle.sample
            ? ' This example uses fictional data.'
            : snapshot.reason
              ? ' This PDF contains plate information only.'
              : '') +
          ' If you did not request it, you can delete this email.',
        attachments: [{ filename, content: Buffer.from(bytes).toString('base64') }],
      }),
    });
    if (!response.ok || !(await response.json()).id) return json({ error: 'delivery' }, 502);
    let optInFailed = false;
    if (data.marketing === true && settings.marketing) {
      try {
        await appendFile(
          process.env.MARKETING_REQUESTS_FILE!,
          JSON.stringify({
            email,
            requestedAt: new Date().toISOString(),
            status: 'pending',
            notice: 'RunTheReg driving tips and offers v1',
          }) + '\n',
          { mode: 0o600 }
        );
      } catch {
        optInFailed = true;
      }
    }
    return json({ queued: true, optInFailed }, 202);
  } catch {
    return json({ error: 'unavailable' }, 502);
  }
}
