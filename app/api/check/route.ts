import { check } from '@/lib/providers';
import { normalise } from '@/lib/vehicle';
import { issueReport } from '@/lib/tickets';

const recent: number[] = [];
function send(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
      ...(status === 429 ? { 'Retry-After': '1' } : {}),
    },
  });
}

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return send({ error: 'forbidden' }, 403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return send({ error: 'invalid' }, 415);
  let reg: string | null;
  try {
    const reader = request.body?.getReader();
    if (!reader) return send({ error: 'invalid' }, 400);
    const decoder = new TextDecoder();
    let body = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (body.length + value.length > 256) {
        await reader.cancel();
        return send({ error: 'invalid' }, 413);
      }
      body += decoder.decode(value);
    }
    reg = normalise(JSON.parse(body).registration);
  } catch {
    return send({ error: 'invalid' }, 400);
  }
  if (!reg) return send({ error: 'invalid' }, 400);
  // Guard upstream quotas per process. Use a shared limiter at the edge for multi-instance deployments.
  if (process.env.DVLA_API_KEY || process.env.DVSA_API_KEY) {
    const now = Date.now();
    while (recent.length && now - recent[0] >= 1000) recent.shift();
    if (recent.length >= 2) return send({ error: 'busy' }, 429);
    recent.push(now);
  }
  const result = await check(reg);
  return result.vehicle
    ? send(issueReport(result.vehicle))
    : send(result, result.error === 'not-found' ? 404 : 503);
}
