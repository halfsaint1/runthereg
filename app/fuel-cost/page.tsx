import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Calculator } from './calculator';
export const metadata = {
  title: 'UK fuel cost calculator',
  description: 'Estimate the cost of a journey from distance, UK mpg and pence per litre.',
  alternates: { canonical: '/fuel-cost' },
};
export default function Page() {
  return (
    <article className="prose">
      <Link href="/" className="inline">
        <ArrowLeft size={17} /> Car check
      </Link>
      <h1>Fuel cost calculator</h1>
      <p>
        Enter your journey distance, average fuel economy and the price at the pump. Change any of the
        example values to update your estimate.
      </p>
      <Calculator />
      <h2>How it works</h2>
      <p>
        Divide miles by UK mpg to find the imperial gallons needed. Multiply by 4.54609 to convert to
        litres, then multiply by the price per litre. Traffic, weather and driving style can change your
        actual fuel use.
      </p>
    </article>
  );
}
