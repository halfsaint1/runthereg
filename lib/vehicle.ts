export function normalise(input: unknown): string | null {
  if (typeof input !== 'string' || !/^[a-zA-Z0-9 ]{2,15}$/.test(input)) return null;
  const reg = input.toUpperCase().replaceAll(' ', '');
  return /^(?:[A-Z]{2}\d{2}[A-Z]{3}|[A-Z]\d{1,3}[A-Z]{3}|[A-Z]{3}\d{1,3}[A-Z]|[A-Z]{1,3}\d{1,4}|\d{1,4}[A-Z]{1,3}|\d{3}[DX]\d{3})$/.test(
    reg
  )
    ? reg
    : null;
}

export function formatPlate(reg: string) {
  return reg
    .replace(/^([A-Z]{2}\d\d|[A-Z]\d{1,3})([A-Z]{3})$/, '$1 $2')
    .replace(/^([A-Z]+)(\d+[A-Z]?)$/, '$1 $2')
    .replace(/^(\d+)([A-Z]+)$/, '$1 $2');
}

export function ageIdentifier(reg: string) {
  if (!/^[A-Z]{2}\d{2}[A-Z]{3}$/.test(reg)) return null;
  const code = Number(reg.slice(2, 4));
  if (code < 2 || code === 50) return null;
  const year = 2000 + (code % 50);
  return code > 50 ? 'September ' + year + ' – February ' + (year + 1) : 'March – August ' + year;
}

export type Mot = {
  date: string;
  result: string;
  expiry?: string;
  reading?: number;
  unit?: 'mi' | 'km';
  notes: { category: string; text: string }[];
};

export type Specifications = Partial<
  Record<
    | 'body'
    | 'trim'
    | 'series'
    | 'origin'
    | 'transmission'
    | 'gears'
    | 'drive'
    | 'aspiration'
    | 'cylinders'
    | 'layout'
    | 'valves'
    | 'power'
    | 'kw'
    | 'powerRpm'
    | 'torque'
    | 'torqueRpm'
    | 'topSpeed'
    | 'combined'
    | 'urban'
    | 'extraUrban'
    | 'length'
    | 'width'
    | 'height'
    | 'wheelbase'
    | 'kerb'
    | 'gross'
    | 'axles'
    | 'seats'
    | 'doors'
    | 'keepers'
    | 'plates'
    | 'colourChanges'
    | 'certificates'
    | 'imported'
    | 'scrapped'
    | 'lastKeeperChange',
    string
  >
>;

export type Vehicle = {
  specs?: Specifications;
  secondaryColour?: string;
  firstUsed?: string;
  dvlaRegistration?: string;
  manufactureDate?: string;
  automated?: string;
  rde?: string;
  registration: string;
  make: string;
  model?: string;
  colour?: string;
  fuel?: string;
  engine?: string;
  year?: string;
  firstRegistration?: string;
  emissions?: string;
  euro?: string;
  v5c?: string;
  approval?: string;
  wheels?: string;
  exportStatus?: string;
  revenueWeight?: string;
  mot?: string;
  expiry?: string;
  tax?: string;
  due?: string;
  tests?: Mot[];
  sources: string[];
  sample?: boolean;
};

export function readings(tests: Mot[]) {
  return tests
    .flatMap((test) => {
      if (!test.unit || test.reading === undefined) return [];
      const miles = test.unit === 'mi' ? test.reading : Math.round(test.reading / 1.609344);
      return [{ date: test.date, miles, value: test.reading, unit: test.unit }];
    })
    .reverse();
}

export const sample: Vehicle = {
  sample: true,
  registration: 'RE21RUN',
  make: 'Volkswagen',
  model: 'Golf R-Line',
  colour: 'Silver',
  year: '2021',
  firstRegistration: '2021-08',
  specs: {
    body: 'Hatchback',
    trim: 'R-Line',
    series: 'Mk8',
    origin: 'Germany',
    transmission: 'Manual',
    gears: '6',
    drive: 'Front-wheel drive',
    aspiration: 'Turbocharged',
    cylinders: '4',
    layout: 'Inline',
    valves: '4',
    power: '148',
    kw: '110',
    powerRpm: '5000',
    torque: '250',
    torqueRpm: '1500',
    topSpeed: '139',
    combined: '49.6',
    length: '4284',
    width: '1789',
    height: '1456',
    wheelbase: '2636',
    kerb: '1310',
    gross: '1830',
    axles: '2',
    seats: '5',
    doors: '5',
    keepers: '1',
    plates: '0',
    certificates: '2',
    colourChanges: '0',
    imported: 'No',
    scrapped: 'No',
    lastKeeperChange: '2024-01-10',
  },
  dvlaRegistration: '2021-08',
  firstUsed: '2021-08-13',
  fuel: 'Petrol',
  engine: '1498',
  emissions: '128',
  v5c: '2024-01-17',
  approval: 'M1',
  wheels: '2 axle rigid body',
  exportStatus: 'No',
  euro: 'Euro 6',
  mot: 'Valid',
  expiry: '2027-08-12',
  tax: 'Taxed',
  due: '2027-08-01',
  sources: [],
  tests: [
    {
      date: '2026-08-03',
      result: 'PASSED',
      expiry: '2027-08-12',
      reading: 32654,
      unit: 'mi',
      notes: [
        { category: 'Advisory', text: 'Offside rear tyre worn close to legal limit on inner edge' },
      ],
    },
    {
      date: '2025-08-08',
      result: 'PASSED',
      expiry: '2026-08-12',
      reading: 25823,
      unit: 'mi',
      notes: [],
    },
    {
      date: '2025-08-06',
      result: 'FAILED',
      reading: 25806,
      unit: 'mi',
      notes: [
        {
          category: 'Major',
          text: 'Nearside front windscreen wiper does not clear the windscreen effectively',
        },
      ],
    },
    {
      date: '2024-08-13',
      result: 'PASSED',
      expiry: '2025-08-12',
      reading: 18436,
      unit: 'mi',
      notes: [],
    },
  ],
};

export const gov = {
  recalls: 'https://www.gov.uk/check-vehicle-recall',
  tax: 'https://www.gov.uk/check-vehicle-tax',
  mot: 'https://www.gov.uk/check-mot-history',
  buying: 'https://www.gov.uk/checks-when-buying-a-used-car',
  defects: 'https://www.gov.uk/getting-an-mot/after-the-test',
  plates:
    'https://assets.publishing.service.gov.uk/media/6694e379fc8e12ac3edafc60/inf104-vehicle-registration-numbers-and-number-plates.pdf#page=6',
};
