export const tools = [
  {
    slug: 'mot-history',
    key: 'mot',
    name: 'MOT history',
    title: 'MOT history check',
    detail: 'See past tests and advisories.',
    headline: 'MOT history.',
    action: 'Check MOT',
    description: 'Look up MOT test results, expiry dates and advisories for a UK vehicle.',
  },
  {
    slug: 'car-tax-check',
    key: 'tax',
    name: 'Tax check',
    title: 'Car tax check',
    detail: 'See tax status and when it’s due.',
    headline: 'Car tax.',
    action: 'Check tax',
    description: 'Check vehicle tax, the next due date and whether a car is registered off the road.',
  },
  {
    slug: 'mileage-check',
    key: 'mileage',
    name: 'Mileage check',
    title: 'Car mileage check',
    detail: 'Track recorded mileage over time.',
    headline: 'Mileage.',
    action: 'Check mileage',
    description: 'Compare odometer readings from past MOT tests and spot unexpected changes.',
  },
  {
    slug: 'car-specs',
    key: 'specs',
    name: 'Car specs',
    title: 'Car specifications by registration',
    detail: 'Find engine, fuel and emissions data.',
    headline: 'Car specs.',
    action: 'Check specs',
    description: 'Find the engine size, fuel type, colour and emissions recorded for a UK car.',
  },
] as const;
export type Tool = (typeof tools)[number];
export const home = {
  title: 'Free UK car check by registration',
  description: 'Check MOT history, tax status, mileage and vehicle specs with a UK registration number.',
  action: 'Check now',
};
