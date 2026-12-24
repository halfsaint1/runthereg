import { ageIdentifier, readings, type Vehicle } from './vehicle';

export type Snapshot = { vehicle: Vehicle; checked: string; ticket?: string; reason?: string };
export function plateOnly(registration: string, reason: string): Snapshot {
  return { vehicle: { registration, make: '', sources: [] }, checked: new Date().toISOString(), reason };
}
export function date(value?: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return 'Unavailable';
  return new Date(value).toLocaleDateString('en-GB', {
    timeZone: 'Europe/London',
    month: 'short',
    day: value.length > 7 ? 'numeric' : undefined,
    year: 'numeric',
  });
}
export function number(n: number) {
  return n.toLocaleString('en-GB');
}
export const sampleDisclaimer = 'Illustrative data only. This sample does not verify a real vehicle.';
export const plateNote =
  'A transferred plate may be older than the vehicle. The age code alone cannot verify the car or its registration.';
export const mileageWarning =
  'A reading decreased. Compare MOT certificates and service records to investigate.';
export const checks = [
  ['Damage & salvage', 'Ask for inspection reports, repair invoices and auction photos.'],
  ['Insurance write-offs', 'Check the insurance loss category and evidence of repairs.'],
  ['Service history', 'Match dated garage invoices to the odometer readings.'],
  ['Outstanding finance', 'Check for finance agreements and request settlement evidence.'],
  ['Theft records', 'Compare the VIN with the V5C and request a stolen vehicle check.'],
  ['Ownership', 'Confirm the seller’s right to sell separately from keeper details.'],
  ['Vehicle valuation', 'Compare local prices for the same trim, age and mileage.'],
];
export function reportData(v: Vehicle) {
  const age = ageIdentifier(v.registration);
  const tests = v.tests ?? [];
  const rows = readings(tests);
  const drop = rows.some((row, i) => i > 0 && row.miles < rows[i - 1].miles);
  const latest = rows.at(-1);
  const days = latest ? (Date.parse(latest.date) - Date.parse(rows[0].date)) / 86400000 : 0;
  const distance = !drop && rows.length > 1 ? latest!.miles - rows[0].miles : undefined;
  const annual =
    days >= 365 && distance !== undefined ? Math.round((distance * 365.25) / days) : undefined;
  const passed = tests.filter((t) => t.result === 'PASSED').length;
  const failed = tests.filter((t) => t.result === 'FAILED').length;
  const passRate = passed + failed ? Math.round((passed * 100) / (passed + failed)) : undefined;
  const advisories = tests
    .flatMap((t) => t.notes)
    .filter((n) => n.category.toLowerCase() === 'advisory').length;
  const spec = v.specs ?? {};
  const unit = (value: string | undefined, suffix: string) =>
    value && Number.isFinite(Number(value)) ? number(Number(value)) + ' ' + suffix : undefined;
  const rpm = (value?: string) => (value ? ' at ' + unit(value, 'rpm') : '');
  const motor = [unit(spec.power, 'bhp'), unit(spec.kw, 'kW')].filter(Boolean).join(' / ');
  const plateFields = {
    'Plate format': age
      ? 'Current style'
      : /^[A-Z]\d{1,3}[A-Z]{3}$/.test(v.registration)
        ? 'Prefix'
        : /^[A-Z]{3}\d{1,3}[A-Z]$/.test(v.registration)
          ? 'Suffix'
          : 'Other format',
    'Age code': age ? v.registration.slice(2, 4) : undefined,
    'Plate age identifier': age ?? 'No modern age code',
  };
  function group(id: string, title: string, fields: Record<string, string | undefined>) {
    return {
      id,
      title,
      fields: Object.entries(fields).filter((item): item is [string, string] => !!item[1]),
    };
  }
  const groups = [
    group('vehicle', 'General information', {
      Make: v.make,
      Model: v.model,
      Variant: spec.trim,
      Series: spec.series,
      Colour: v.colour,
      'Secondary colour': v.secondaryColour,
      'Body style': spec.body,
      'Country of origin': spec.origin,
      'Year manufactured': v.year,
      'Manufacture date': v.manufactureDate && date(v.manufactureDate),
      'First registration': v.firstRegistration && date(v.firstRegistration),
      'First use': v.firstUsed && date(v.firstUsed),
    }),
    group('engine', 'Engine & performance', {
      'Engine capacity': unit(v.engine, 'cc'),
      Aspiration: spec.aspiration,
      Cylinders: [spec.cylinders, spec.layout].filter(Boolean).join(' · '),
      'Valves per cylinder': spec.valves,
      'Peak power': motor && motor + rpm(spec.powerRpm),
      'Peak torque': spec.torque && unit(spec.torque, 'Nm') + rpm(spec.torqueRpm),
      'Top speed': unit(spec.topSpeed, 'mph'),
      Transmission: spec.transmission,
      'Forward gears': spec.gears,
      Drivetrain: spec.drive,
    }),
    group('fuel', 'Fuel & emissions', {
      'Fuel type': v.fuel,
      'CO₂ emissions': unit(v.emissions, 'g/km'),
      'Euro standard': v.euro,
      'Real driving emissions': v.rde,
      'Combined economy': unit(spec.combined, 'mpg'),
      'Combined consumption':
        Number(spec.combined) > 0
          ? (282.480936 / Number(spec.combined)).toFixed(1) + ' L/100 km'
          : undefined,
      'Urban economy': unit(spec.urban, 'mpg'),
      'Extra-urban economy': unit(spec.extraUrban, 'mpg'),
    }),
    group('registration', 'Tax & registration', {
      'Vehicle tax': v.tax || 'Unavailable',
      'Tax due': v.due && date(v.due),
      'First DVLA registration': v.dvlaRegistration && date(v.dvlaRegistration),
      'Latest V5C issued': v.v5c && date(v.v5c),
      'V5C certificates': spec.certificates,
      'Marked for export': v.exportStatus,
      Imported: spec.imported,
      'Marked as scrapped': spec.scrapped,
    }),
    group('plates', 'Keeper & plate history', {
      ...plateFields,
      'Previous keepers': spec.keepers ?? 'Not checked',
      'Last keeper change': spec.lastKeeperChange && date(spec.lastKeeperChange),
      'Plate changes': spec.plates ?? 'Not checked',
      'Colour changes': spec.colourChanges,
    }),
    group('dimensions', 'Dimensions & weight', {
      Length: unit(spec.length, 'mm'),
      Width: unit(spec.width, 'mm'),
      Height: unit(spec.height, 'mm'),
      Wheelbase: unit(spec.wheelbase, 'mm'),
      'Kerb weight': unit(spec.kerb, 'kg'),
      'Maximum mass': unit(spec.gross, 'kg'),
      'Revenue weight': unit(v.revenueWeight, 'kg'),
    }),
    group('body', 'Body & equipment', {
      Doors: spec.doors,
      Seats: spec.seats,
      Axles: spec.axles,
      'Wheel plan': v.wheels,
      'Type approval': v.approval,
      'Automated vehicle': v.automated,
    }),
  ].filter((group) => group.fields.length);
  return {
    groups,
    plateFields: group('plate', 'Registration details', plateFields).fields,
    tests,
    rows,
    drop,
    latest,
    passed,
    failed,
    passRate,
    advisories,
    distance,
    annual,
    source:
      v.sources.join(' · ') +
      (['DVLA', 'DVSA'].every((name) => v.sources.includes(name)) ? '' : ' · Partial report'),
  };
}
