import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeRecords } from '../lib/providers';
import { enrich } from '../lib/specifications';
import { reportData } from '../lib/report';
import { sample } from '../lib/vehicle';

test('enrichment matches the official identity, preserves zero and excludes private fields', () => {
  const vehicle = mergeRecords(
    'AB12CDE',
    {
      make: 'FORD',
      yearOfManufacture: 2012,
      co2Emissions: 0,
      automatedVehicle: false,
      monthOfFirstDvlaRegistration: '2012-05',
    },
    { secondaryColour: 'BLACK', firstUsedDate: '2012-05-01' }
  );
  const reg = {
    Vrm: 'AB12 CDE',
    Make: 'Ford',
    YearOfManufacture: 2012,
    Transmission: 'Manual',
    Vin: 'private',
    EngineNumber: 'private',
    Co2Emissions: 110,
  };
  const raw = {
    Response: {
      StatusCode: 'Success',
      DataItems: {
        VehicleRegistration: reg,
        TechnicalDetails: {
          Dimensions: { Height: 1555, WheelBase: 'NA' },
          Consumption: { Combined: { Mpg: 50 } },
          Performance: { Torque: { Nm: 200 }, Power: { Bhp: 125 } },
        },
        VehicleHistory: {
          NumberOfPreviousKeepers: 0,
          PlateChangeCount: 0,
          KeeperChangesList: [{ DateOfLastKeeperChange: '2022-05-01T00:00:00' }],
        },
      },
    },
  };
  const output = enrich(vehicle, raw);
  assert.deepEqual(output.sources, ['DVLA', 'DVSA', 'UK Vehicle Data']);
  assert.ok(!JSON.stringify(output).includes('private'));
  const { groups } = reportData(output);
  const fields = Object.fromEntries(groups.flatMap((g) => g.fields));
  assert.equal(fields['CO₂ emissions'], '0 g/km');
  assert.equal(fields['First DVLA registration'], 'May 2012');
  assert.equal(fields['Automated vehicle'], 'No');
  assert.equal(fields['Secondary colour'], 'BLACK');
  assert.equal(fields['Combined consumption'], '5.6 L/100 km');
  assert.equal(fields['Previous keepers'], '0');
  assert.equal(fields['Last keeper change'], '1 May 2022');
  assert.equal(fields.Height, '1,555 mm');
  assert.equal(fields.Wheelbase, undefined);
  assert.equal(fields['Peak torque'], '200 Nm');
  reg.Make = 'OTHER';
  assert.equal(enrich(vehicle, raw), vehicle);
  reg.Make = 'FORD';
  reg.Vrm = 'ZZ12AAA';
  assert.equal(enrich(vehicle, raw), vehicle);
  assert.equal(enrich(vehicle, null), vehicle);
});
test('mileage rates cover measured intervals and omit unreliable estimates', () => {
  const data = reportData(sample);
  assert.equal(data.distance, 14218);
  assert.equal(data.passRate, 75);
  assert.equal(data.advisories, 1);
  assert.equal(data.annual, Math.round((14218 * 365.25) / 720));
  const tests = sample.tests!;
  const lower = reportData({ ...sample, tests: [{ ...tests[0], reading: 2000 }, tests[3]] });
  assert.equal(lower.drop, true);
  assert.equal(lower.distance, undefined);
  assert.equal(lower.annual, undefined);
  assert.equal(reportData({ ...sample, tests: tests.slice(1, 3) }).annual, undefined);
  assert.equal(reportData({ ...sample, tests: [] }).passRate, undefined);
});
