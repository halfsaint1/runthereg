import Link from 'next/link';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { gov } from '@/lib/vehicle';

export const metadata = {
  title: 'UK driver guides',
  description: 'Read an MOT report, check mileage, understand vehicle tax and plan a used car viewing.',
  alternates: { canonical: '/guides' },
};
export default function Page() {
  return (
    <article className="prose">
      <Link href="/" className="inline">
        <ArrowLeft size={17} /> Car check
      </Link>
      <h1>Driver guides</h1>
      <p>Make sense of the paperwork before you go for a test drive.</p>
      <details open>
        <summary>
          What to check before buying a used car
          <ChevronDown />
        </summary>
        <p>
          Ask for the registration number, make, model and MOT test number before travelling. Compare the
          seller’s description with the <a href={gov.tax}>DVLA record</a>. Check past tests and ask for
          invoices for any work the seller says has been done.
        </p>
        <p>
          At the viewing, match the vehicle identification number and engine number to the original V5C
          log book. Follow the <a href={gov.buying}>GOV.UK used vehicle checklist</a> for document and
          recall checks. Arrange a mechanical inspection if you have doubts.
        </p>
      </details>
      <details>
        <summary>
          How to read an MOT result
          <ChevronDown />
        </summary>
        <p>
          A pass can still come with advisories and minor defects. Scan several years for the same issue.
          For example, if a tyre advisory appears twice, ask when the tyres were replaced and look at the
          dated receipt.
        </p>
        <p>
          A major or dangerous defect leads to a failed test. Read the{' '}
          <a href={gov.defects}>official MOT result guidance</a> before driving after a failure. A later
          pass records the outcome on that test date.
        </p>
      </details>
      <details>
        <summary>
          What a drop in mileage means
          <ChevronDown />
        </summary>
        <p>
          Start with the oldest <a href={gov.mot}>MOT reading</a> and check the unit next to each number.
          An imported vehicle may have readings in kilometres and miles. Compare like units and check for
          a retest a few days after a failure.
        </p>
        <p>
          If a reading still drops, ask about an instrument replacement or a recording error. Compare
          service invoices and certificates before drawing a conclusion. A rising sequence alone can’t
          prove mileage is genuine.
        </p>
      </details>
      <details>
        <summary>
          Understanding tax and SORN
          <ChevronDown />
        </summary>
        <p>
          SORN means Statutory Off Road Notification. It tells DVLA the vehicle is kept off the road.
          Check the status again if the seller has just made a change. <a href={gov.tax}>GOV.UK</a>{' '}
          advises allowing up to two working days after approval for the record to update.
        </p>
      </details>
      <details>
        <summary>
          How old is a number plate?
          <ChevronDown />
        </summary>
        <p>
          On a modern plate like AB12 CDE, the two digits identify a six-month period. The 12 series
          covers March to August 2012. Add 50 for September to the following February, so 62 covers
          September 2012 to February 2013.
        </p>
        <p>
          A plate can move between cars. Compare the{' '}
          <a href={gov.plates}>DVLA age identifier table (PDF)</a> with the vehicle’s first registration
          date.
        </p>
      </details>
    </article>
  );
}
