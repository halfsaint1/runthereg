import { enrich, specifications } from './specifications';
import { normalise, type Vehicle, type Mot } from './vehicle';

type RecordData = Record<string, unknown>;
function record(value: unknown): RecordData {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid provider data');
  return value as RecordData;
}
function field(value: unknown) {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).trim().slice(0, 500) || undefined
    : undefined;
}
function date(value: unknown) {
  const raw = field(value)?.slice(0, 10);
  return raw && /^\d{4}-\d\d-\d\d$/.test(raw) && Number.isFinite(Date.parse(raw)) ? raw : undefined;
}
function parseTests(raw: unknown): Mot[] {
  if (!Array.isArray(raw)) throw Error('Invalid test data');
  return raw
    .map(record)
    .sort((a, b) => String(b.completedDate).localeCompare(String(a.completedDate)))
    .flatMap((item): Mot[] => {
      const completed = date(item.completedDate);
      const result = field(item.testResult)?.toUpperCase();
      if (!completed || !result) return [];
      const unit = field(item.odometerUnit)?.toLowerCase();
      const reading = field(item.odometerValue);
      const notes = Array.isArray(item.defects)
        ? item.defects.map(record).map((note) => ({
            category: note.dangerous === true ? 'Dangerous' : (field(note.type) ?? 'Note'),
            text: field(note.text) ?? 'Details unavailable',
          }))
        : [];
      return [
        {
          date: completed,
          result,
          expiry: date(item.expiryDate),
          unit: unit === 'mi' || unit === 'km' ? unit : undefined,
          reading:
            reading &&
            /^\d{1,9}$/.test(reading) &&
            (!item.odometerResultType ||
              ['READ', 'OK'].includes(String(item.odometerResultType).toUpperCase()))
              ? Number(reading)
              : undefined,
          notes,
        },
      ];
    });
}

export function mergeRecords(registration: string, dvla?: RecordData, dvsa?: RecordData): Vehicle {
  const tests = dvsa && parseTests(dvsa.motTests ?? []);
  const first = field(dvla?.monthOfFirstRegistration);
  const ukMonth = field(dvla?.monthOfFirstDvlaRegistration);
  return {
    registration,
    sources: [...(dvla ? ['DVLA'] : []), ...(dvsa ? ['DVSA'] : [])],
    make: field(dvla?.make) ?? field(dvsa?.make) ?? 'Vehicle',
    model: field(dvsa?.model),
    colour: field(dvla?.colour) ?? field(dvsa?.primaryColour),
    fuel: field(dvla?.fuelType) ?? field(dvsa?.fuelType),
    engine: field(dvla?.engineCapacity) ?? field(dvsa?.engineSize),
    year: field(dvla?.yearOfManufacture) ?? date(dvsa?.manufactureDate)?.slice(0, 4),
    firstRegistration:
      date(dvsa?.registrationDate) ?? (first && /^\d{4}-\d\d$/.test(first) ? first : undefined),
    secondaryColour: field(dvsa?.secondaryColour),
    firstUsed: date(dvsa?.firstUsedDate),
    manufactureDate: date(dvsa?.manufactureDate),
    dvlaRegistration: ukMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(ukMonth) ? ukMonth : undefined,
    automated:
      typeof dvla?.automatedVehicle === 'boolean' ? (dvla.automatedVehicle ? 'Yes' : 'No') : undefined,
    rde: field(dvla?.realDrivingEmissions),
    euro: field(dvla?.euroStatus),
    v5c: date(dvla?.dateOfLastV5CIssued),
    approval: field(dvla?.typeApproval),
    wheels: field(dvla?.wheelPlan),
    exportStatus:
      typeof dvla?.markedForExport === 'boolean' ? (dvla.markedForExport ? 'Yes' : 'No') : undefined,
    revenueWeight: field(dvla?.revenueWeight),
    emissions: field(dvla?.co2Emissions),
    mot: field(dvla?.motStatus),
    expiry: date(dvla?.motExpiryDate) ?? tests?.find((t) => t.result === 'PASSED' && t.expiry)?.expiry,
    tax: field(dvla?.taxStatus),
    due: date(dvla?.taxDueDate),
    tests,
  };
}

async function request(url: string, options: RequestInit) {
  return fetch(url, {
    ...options,
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(5500),
  });
}

let access: { token: string; until: number } | undefined;
let pending: Promise<string> | undefined;
async function getToken() {
  const { DVSA_TENANT_ID, DVSA_CLIENT_ID, DVSA_CLIENT_SECRET } = process.env;
  if (!DVSA_TENANT_ID || !DVSA_CLIENT_ID || !DVSA_CLIENT_SECRET) throw Error('Missing DVSA credentials');
  const response = await request(
    'https://login.microsoftonline.com/' + encodeURIComponent(DVSA_TENANT_ID) + '/oauth2/v2.0/token',
    {
      method: 'POST',
      body: new URLSearchParams({
        client_id: DVSA_CLIENT_ID,
        client_secret: DVSA_CLIENT_SECRET,
        grant_type: 'client_credentials',
        scope: 'https://tapi.dvsa.gov.uk/.default',
      }),
    }
  );
  if (!response.ok) throw Error('Token unavailable');
  const data = record(await response.json());
  if (typeof data.access_token !== 'string' || !data.access_token) throw Error('Token unavailable');
  access = { token: data.access_token, until: Date.now() + (Number(data.expires_in) - 60) * 1000 };
  return access.token;
}
async function lookup(reg: string, service: 'DVSA' | 'DVLA') {
  const key = service === 'DVSA' ? process.env.DVSA_API_KEY : process.env.DVLA_API_KEY;
  if (!key) return 'offline';
  try {
    let response: Response;
    if (service === 'DVLA') {
      response = await request(
        'https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles',
        {
          method: 'POST',
          headers: { 'x-api-key': key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ registrationNumber: reg }),
        }
      );
    } else {
      const token =
        access && access.until > Date.now()
          ? access.token
          : await (pending ??= getToken().finally(() => {
              pending = undefined;
            }));
      response = await request('https://history.mot.api.gov.uk/v1/trade/vehicles/registration/' + reg, {
        headers: { 'X-API-Key': key, Authorization: 'Bearer ' + token },
      });
      if (response.status === 401) access = undefined;
    }
    if (response.status === 404) return 'not-found';
    if (!response.ok) return 'error';
    const data = record(await response.json());
    if (normalise(service === 'DVSA' ? data.registration : data.registrationNumber) !== reg)
      return 'error';
    if (service === 'DVSA') parseTests(data.motTests ?? []);
    return data;
  } catch {
    return 'error';
  }
}

export async function check(reg: string) {
  const [dvla, dvsa, extra] = await Promise.all([
    lookup(reg, 'DVLA'),
    lookup(reg, 'DVSA'),
    process.env.DVLA_API_KEY || process.env.DVSA_API_KEY ? specifications(reg) : undefined,
  ]);
  if (typeof dvla === 'string' && typeof dvsa === 'string') {
    if (dvla === 'error' || dvsa === 'error') return { error: 'unavailable' };
    if (dvla === 'not-found' || dvsa === 'not-found') return { error: 'not-found' };
    return { error: 'offline' };
  }
  const vehicle = mergeRecords(
    reg,
    typeof dvla === 'string' ? undefined : dvla,
    typeof dvsa === 'string' ? undefined : dvsa
  );
  return { vehicle: extra ? enrich(vehicle, extra) : vehicle };
}
