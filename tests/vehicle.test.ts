import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ageIdentifier, formatPlate, normalise, readings } from '../lib/vehicle';
import { check, mergeRecords } from '../lib/providers';
import { POST } from '../app/api/check/route';

const original = { ...process.env };
const keys = ['DVLA_API_KEY', 'DVSA_API_KEY', 'DVSA_TENANT_ID', 'DVSA_CLIENT_ID', 'DVSA_CLIENT_SECRET'];
function credentials(on: boolean) {
  for (const key of keys) process.env[key] = on ? 'test-value' : '';
}
afterEach(() => {
  for (const key of keys) {
    if (original[key] === undefined) delete process.env[key];
    else process.env[key] = original[key];
  }
});
test('registration formats and spacing', () => {
  for (const plate of ['AB12 CDE', 'A1 ABC', 'ABC 123A', 'AZZ 0123', '1 A', 'A 1', '1234 ABC']) {
    const reg = normalise(plate.toLowerCase());
    assert.ok(reg);
    assert.equal(formatPlate(reg), plate);
  }
  for (const bad of [null, 123, '', 'NOTAREG', '12345', 'AB-12-CDE', 'AB12CDE!', 'A1A1A1', 'ß1234']) {
    assert.equal(normalise(bad), null);
  }
});
test('age identifiers cover the first series and both seasons', () => {
  assert.equal(ageIdentifier('AB51ABC'), 'September 2001 – February 2002');
  assert.equal(ageIdentifier('AB02ABC'), 'March – August 2002');
  assert.equal(ageIdentifier('AB75ABC'), 'September 2025 – February 2026');
  for (const plate of ['AB50ABC', 'AB01ABC', 'A1', 'ABC123A']) assert.equal(ageIdentifier(plate), null);
});
test('records are projected, sorted and compared using the correct units', () => {
  const vehicle = mergeRecords(
    'AB12CDE',
    { make: 'BMW', co2Emissions: 0, engineCapacity: 2020, internalData: 1 },
    {
      model: 'TEST',
      motTests: [
        {
          completedDate: '2025-07-11 15:24:10',
          testResult: 'PASSED',
          expiryDate: '2026-07-10',
          odometerValue: '16093',
          odometerUnit: 'KM',
        },
        {
          completedDate: '2026-07-09',
          testResult: 'FAILED',
          odometerValue: '12000',
          odometerUnit: 'mi',
          defects: [{ text: 'Example', dangerous: true }],
        },
        {
          completedDate: '2024-07-12',
          testResult: 'PASSED',
          odometerValue: 0,
          odometerUnit: 'mi',
          odometerResultType: 'NO_ODOMETER',
        },
      ],
    }
  );
  assert.equal(vehicle.expiry, '2026-07-10');
  assert.equal(vehicle.emissions, '0');
  assert.equal(vehicle.tests?.[0].notes[0].category, 'Dangerous');
  assert.deepEqual(
    readings(vehicle.tests!).map((x) => x.miles),
    [10000, 12000]
  );
  assert.equal('internalData' in vehicle, false);
  assert.equal(vehicle.mot, undefined);
});
test('provider access is server-side and overlapping requests share an access token', async (t) => {
  credentials(true);
  let grants = 0;
  const calls: { url: string; options: RequestInit }[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    calls.push({ url, options });
    if (url.includes('login.microsoftonline.com')) {
      grants++;
      return Response.json({ access_token: 'token', expires_in: 3600 });
    }
    if (url.includes('driver-vehicle-licensing'))
      return Response.json({ registrationNumber: 'AB12CDE', make: 'ROVER', taxStatus: 'Untaxed' });
    return Response.json({ registration: 'AB12CDE', motTests: [] });
  });
  const [result] = await Promise.all([check('AB12CDE'), check('AB12CDE')]);
  assert.deepEqual(result.vehicle?.sources, ['DVLA', 'DVSA']);
  assert.equal(grants, 1);
  const dvla = calls.find((c) => c.url.includes('driver-vehicle-licensing'))!;
  assert.equal(dvla.options.method, 'POST');
  assert.equal(dvla.url.includes('AB12CDE'), false);
  assert.equal(dvla.options.body, JSON.stringify({ registrationNumber: 'AB12CDE' }));
  assert.equal(new Headers(calls.at(-1)?.options.headers).get('Authorization'), 'Bearer token');
});
test('a mismatched registration never contributes to a partial report', async (t) => {
  credentials(true);
  t.mock.method(globalThis, 'fetch', async (url: string) =>
    url.includes('vehicle-licensing')
      ? Response.json({ registrationNumber: 'AB12CDE', taxStatus: 'Taxed' })
      : Response.json({ registration: 'ZZ12CDE', model: 'WRONG' })
  );
  const result = await check('AB12CDE');
  assert.deepEqual(result.vehicle?.sources, ['DVLA']);
  assert.equal(result.vehicle?.model, undefined);
});
test('malformed provider data cannot discard a valid response', async (t) => {
  credentials(true);
  t.mock.method(globalThis, 'fetch', async (url: string) =>
    url.includes('vehicle-licensing')
      ? Response.json({ registrationNumber: 'AB12CDE', make: 'ROVER' })
      : Response.json({ registration: 'AB12CDE', motTests: 'broken' })
  );
  assert.equal((await check('AB12CDE')).vehicle?.make, 'ROVER');
});

const call = (registration: unknown, headers = {}) =>
  POST(
    new Request('http://localhost/api/check', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ registration }),
    })
  );
test('endpoint rejects invalid, cross-site and oversized requests', async () => {
  assert.equal((await call({})).status, 400);
  assert.equal((await call('ABC')).status, 400);
  assert.equal((await call('A'.repeat(300))).status, 413);
  assert.equal((await call('AB12CDE', { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await call('AB12CDE', { 'content-type': 'text/plain' })).status, 415);
});
test('without keys, even the sample plate never returns fictional live data', async () => {
  credentials(false);
  const response = await call('RE21 RUN');
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await response.json(), { error: 'offline' });
});
test('no match, upstream failure and throttling have distinct statuses', async (t) => {
  credentials(false);
  process.env.DVLA_API_KEY = 'test-key';
  let status = 404;
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status }));
  assert.equal((await call('AB12CDE')).status, 404);
  status = 500;
  assert.equal((await call('AB12CDE')).status, 503);
  assert.equal((await call('AB12CDE')).status, 429);
});
