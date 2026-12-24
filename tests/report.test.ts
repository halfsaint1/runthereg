import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { readFile, mkdtemp, unlink, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { POST, GET } from '../app/api/report/route';
import { sample } from '../lib/vehicle';
import { issueReport } from '../lib/tickets';
import { createPDF } from '../lib/pdf';

const env = { ...process.env };
afterEach(() => {
  for (const key of ['RESEND_API_KEY', 'REPORT_FROM', 'MARKETING_REQUESTS_FILE']) {
    if (env[key] === undefined) delete process.env[key];
    else process.env[key] = env[key];
  }
});
function request(data: object) {
  return POST(
    new Request('http://localhost/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  );
}
test('sample download is a three-page PDF marked as an example', async () => {
  const result = await request({ method: 'download', sample: true });
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('content-type'), 'application/pdf');
  const doc = await PDFDocument.load(await result.arrayBuffer());
  assert.equal(doc.getPageCount(), 3);
  assert.match(doc.getTitle()!, /SAMPLE REPORT/);
});
test('only signed live records can be exported, failed checks produce plate-only PDFs', async () => {
  const { ticket } = issueReport({ ...sample, sample: false, sources: ['DVLA', 'DVSA'] });
  const result = await request({ method: 'download', ticket });
  const pdf = await PDFDocument.load(await result.arrayBuffer());
  assert.match(pdf.getTitle()!, /VEHICLE REPORT/);
  const bad = await request({ method: 'download', ticket: 'A' + ticket });
  assert.equal(bad.status, 410);
  const plate = await request({ method: 'download', registration: 'AA12AAA', vehicle: sample });
  const single = await PDFDocument.load(await plate.arrayBuffer());
  assert.match(single.getTitle()!, /PLATE INFORMATION ONLY/);
  assert.equal(single.getPageCount(), 1);
});
test('long MOT histories paginate', async () => {
  const pdf = await createPDF({
    vehicle: { ...sample, tests: Array.from({ length: 35 }, () => sample.tests![0]) },
    checked: new Date().toISOString(),
  });
  assert.ok((await PDFDocument.load(pdf)).getPageCount() > 4);
});
test('email disabled without credentials and rejects multiple recipients', async () => {
  delete process.env.RESEND_API_KEY;
  assert.equal((await GET().json()).email, false);
  assert.equal((await request({ method: 'email', email: 'x@example.com', sample: true })).status, 503);
  assert.equal(
    (await request({ method: 'email', email: 'x@example.com, y@example.com', sample: true })).status,
    400
  );
});
test('the mail adapter attaches a PDF, throttles repeats and separates marketing requests', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'runthereg-test-'));
  const file = join(dir, 'requests.jsonl');
  process.env.MARKETING_REQUESTS_FILE = file;
  process.env.REPORT_FROM = 'reports@example.com';
  process.env.RESEND_API_KEY = 'test-only';
  const calls: RequestInit[] = [];
  t.mock.method(globalThis, 'fetch', async (_: string, init: RequestInit) => {
    calls.push(init);
    return Response.json({ id: 'local' });
  });
  try {
    const params = { sample: true, method: 'email', email: 'volunteer@example.com' };
    assert.equal((await request(params)).status, 202);
    await assert.rejects(readFile(file), { code: 'ENOENT' });
    const data = JSON.parse(String(calls[0].body));
    assert.deepEqual(data.to, [params.email]);
    const doc = await PDFDocument.load(Buffer.from(data.attachments[0].content, 'base64'));
    assert.equal(doc.getPageCount(), 3);
    assert.equal((await request(params)).status, 429);
    assert.equal(
      (await request({ ...params, email: 'second@example.com', marketing: true })).status,
      202
    );
    const line = await readFile(file, 'utf8');
    assert.equal(JSON.parse(line).status, 'pending');
    assert.equal(JSON.parse(line).email, 'second@example.com');
    assert.ok(!line.includes(sample.registration));
  } finally {
    await unlink(file).catch(() => {});
    await rmdir(dir);
  }
});
