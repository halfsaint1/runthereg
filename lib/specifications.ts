import { get } from 'node:https';
import { normalise, type Vehicle } from './vehicle';

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
function field(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number') return;
  const text = String(value).trim();
  return !text || /^(?:N\/?A|null|unknown|not available)$/i.test(text) || text.length > 100
    ? undefined
    : text;
}
function numeric(value: unknown) {
  const raw = field(value);
  return raw && /^\d{1,8}(?:\.\d{1,5})?$/.test(raw) ? raw : undefined;
}
function flag(value: unknown) {
  return typeof value === 'boolean' ? (value ? 'Yes' : 'No') : undefined;
}

// Only supplement a matching official record. Do not forward raw data or identifiers.
export function enrich(vehicle: Vehicle, raw: unknown): Vehicle {
  const response = object(object(raw).Response);
  const items = object(response.DataItems);
  const reg = object(items.VehicleRegistration ?? response.VehicleRegistration);
  const make = field(reg.Make);
  if (
    response.StatusCode !== 'Success' ||
    normalise(reg.Vrm) !== vehicle.registration ||
    !make ||
    make.toLowerCase() !== vehicle.make.toLowerCase() ||
    (vehicle.year && numeric(reg.YearOfManufacture) && vehicle.year !== numeric(reg.YearOfManufacture))
  )
    return vehicle;
  const smmt = object(items.SmmtDetails ?? response.SmmtDetails);
  const details = object(items.TechnicalDetails);
  const size = object(details.Dimensions);
  const general = object(details.General);
  const engine = object(general.Engine);
  const performance = object(details.Performance);
  const power = object(performance.Power);
  const torque = object(performance.Torque);
  const consumption = object(details.Consumption);
  const history = object(items.VehicleHistory);
  const changes = Array.isArray(history.KeeperChangesList) ? history.KeeperChangesList : [];
  const dates = changes
    .map((item) => field(object(item).DateOfLastKeeperChange)?.slice(0, 10))
    .filter((d): d is string => !!d && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)))
    .sort();
  return {
    ...vehicle,
    sources: [...vehicle.sources, 'UK Vehicle Data'],
    model: vehicle.model ?? field(reg.Model),
    fuel: vehicle.fuel ?? field(reg.FuelType),
    engine: vehicle.engine ?? numeric(reg.EngineCapacity),
    emissions: vehicle.emissions ?? numeric(reg.Co2Emissions) ?? numeric(performance.Co2),
    euro: vehicle.euro ?? field(general.EuroStatus),
    wheels: vehicle.wheels ?? field(reg.WheelPlan),
    approval: vehicle.approval ?? field(general.TypeApprovalCategory),
    specs: {
      body: field(smmt.BodyStyle) ?? field(size.BodyShape) ?? field(reg.DoorPlanLiteral),
      trim: field(smmt.ModelVariant),
      series: field(smmt.Series),
      origin: field(smmt.CountryOfOrigin),
      transmission: field(smmt.Transmission) ?? field(reg.Transmission),
      gears: numeric(smmt.NumberOfGears) ?? numeric(reg.GearCount),
      drive: field(general.DrivingAxle) ?? field(smmt.DriveType),
      aspiration: field(engine.Aspiration),
      cylinders: numeric(engine.NumberOfCylinders),
      layout: field(engine.CylinderArrangement),
      valves: numeric(engine.ValvesPerCylinder),
      power: numeric(power.Bhp),
      kw: numeric(power.Kw),
      powerRpm: numeric(power.Rpm),
      torque: numeric(torque.Nm),
      torqueRpm: numeric(torque.Rpm),
      topSpeed: numeric(object(performance.MaxSpeed).Mph),
      combined: numeric(object(consumption.Combined).Mpg),
      urban: numeric(object(consumption.UrbanCold).Mpg),
      extraUrban: numeric(object(consumption.ExtraUrban).Mpg),
      length: numeric(size.CarLength),
      width: numeric(size.Width),
      height: numeric(size.Height),
      wheelbase: numeric(size.WheelBase),
      kerb: numeric(size.KerbWeight),
      gross: numeric(size.GrossVehicleWeight) ?? numeric(reg.MaxPermissibleMass),
      axles: numeric(size.NumberOfAxles),
      seats: numeric(size.NumberOfSeats) ?? numeric(reg.SeatingCapacity),
      doors: numeric(smmt.NumberOfDoors),
      keepers: numeric(history.NumberOfPreviousKeepers),
      plates: numeric(history.PlateChangeCount),
      colourChanges: numeric(history.ColourChangeCount),
      certificates: numeric(history.V5CCertificateCount),
      imported: flag(reg.Imported),
      scrapped: flag(reg.Scrapped),
      lastKeeperChange: dates.at(-1),
    },
  };
}

// Keep the provider's query-string credential out of Next's fetch logs and reject redirects.
export async function specifications(registration: string) {
  const { UKVD_API_KEY: key, UKVD_PACKAGE: pkg } = process.env;
  if (!key || !pkg || !/^[a-zA-Z0-9_-]+$/.test(pkg)) return;
  const url = new URL('https://uk1.ukvehicledata.co.uk/api/datapackage/' + pkg);
  url.search = new URLSearchParams({
    v: '2',
    api_nullitems: '1',
    auth_apikey: key,
    key_VRM: registration,
  }).toString();
  return new Promise<unknown>((resolve, reject) => {
    const req = get(url, { signal: AbortSignal.timeout(5500) }, (res) => {
      res.on('error', reject);
      if (res.statusCode !== 200) {
        res.destroy();
        resolve(undefined);
        return;
      }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        data += chunk;
        if (data.length > 1000000) res.destroy(new Error('Oversized vehicle data'));
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve(undefined);
        }
      });
    });
    req.on('error', reject);
  }).catch(() => undefined);
}
