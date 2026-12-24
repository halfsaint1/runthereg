import Link from 'next/link';
import { ArrowRight, ChevronDown, Fuel } from 'lucide-react';
import { home, tools, type Tool } from '@/lib/tools';
import { gov } from '@/lib/vehicle';
import { Search } from './search';

function Partner() {
  const { PARTNER_NAME, PARTNER_URL } = process.env;
  if (
    !PARTNER_NAME ||
    !PARTNER_URL ||
    !URL.canParse(PARTNER_URL) ||
    new URL(PARTNER_URL).protocol !== 'https:'
  )
    return null;
  return (
    <aside className="sponsor wrap">
      <small>Advertisement · We may earn a commission</small>
      <a href={PARTNER_URL} rel="sponsored nofollow noreferrer">
        {PARTNER_NAME} <ArrowRight size={18} />
      </a>
    </aside>
  );
}

export function Landing({ tool }: { tool?: Tool }) {
  const info = tool ?? home;
  const descriptions = {
    home: 'Check your plate’s age, then find MOT history, tax status and vehicle details on GOV.UK.',
    mot: 'Check your plate’s age and look up MOT results, expiry dates and advisories on GOV.UK.',
    tax: 'Check your plate’s age and find vehicle tax, due dates and SORN status on GOV.UK.',
    mileage: 'Check your plate’s age and compare recorded mileage from MOT tests on GOV.UK.',
    specs: 'Check your plate’s age and find the vehicle’s fuel type, colour and engine size on GOV.UK.',
  };
  const live =
    process.env.DVLA_API_KEY &&
    process.env.DVSA_API_KEY &&
    process.env.DVSA_CLIENT_ID &&
    process.env.DVSA_CLIENT_SECRET &&
    process.env.DVSA_TENANT_ID;
  return (
    <>
      <section className={tool ? 'hero' : 'hero home-hero'}>
        <img
          className="landscape"
          src="/golf.webp"
          alt=""
          fetchPriority="high"
          width="2079"
          height="756"
        />
        <div className="wrap hero-inner">
          <h1>
            {tool?.headline ?? 'Know the car.'}
            <br />
            <em>Run the reg.</em>
          </h1>
          <p className="lede">{live ? info.description : descriptions[tool?.key ?? 'home']}</p>
          <Search action={info.action} />
        </div>
      </section>
      <section className="wrap toolbox" id="tools">
        <div className="section-head">
          <h2>Free vehicle tools</h2>
          <Link href="/fuel-cost">
            <Fuel size={18} /> Fuel cost calculator <ArrowRight size={17} />
          </Link>
        </div>
        <div className="tools">
          {tools.map((t) => (
            <Link key={t.slug} href={t === tool ? '/' : '/' + t.slug} className={'tool ' + t.key}>
              <h3>{t === tool ? 'Full car check' : t.name}</h3>
              <p>{t === tool ? 'Explore the complete vehicle report.' : t.detail}</p>
              <ArrowRight size={22} />
              <img src={'/' + t.key + '.webp'} width="150" height="150" alt="" />
            </Link>
          ))}
        </div>
      </section>
      <Partner />
      <section className="wrap faq">
        <div>
          <h2>Common questions</h2>
          <Link className="inline" href="/guides">
            Read our driver guides <ArrowRight size={17} />
          </Link>
        </div>
        <div>
          <details>
            <summary>
              What does a free check include?
              <ChevronDown />
            </summary>
            <p>
              Enter a registration to decode a modern number plate and find vehicle records. With live
              access, DVLA supplies tax and vehicle details, and DVSA supplies MOT tests and mileage. If
              live records are unavailable here, follow the GOV.UK links in your result. Finance, theft
              and insurance write-offs are outside this check.
            </p>
          </details>
          <details>
            <summary>
              Where can I verify the results?
              <ChevronDown />
            </summary>
            <p>
              Use GOV.UK to confirm <a href={gov.mot}>MOT history</a> and{' '}
              <a href={gov.tax}>vehicle tax</a>. Recent changes can take time to appear. A past MOT pass
              doesn’t guarantee a car’s condition today.
            </p>
          </details>
          <details>
            <summary>
              Can I check a private plate?
              <ChevronDown />
            </summary>
            <p>
              Yes. Enter the current registration, with or without spaces. A personalised plate can be
              older than the vehicle, so check its date of first registration too.
            </p>
          </details>
          <details>
            <summary>
              Do I need an account?
              <ChevronDown />
            </summary>
            <p>
              No. Save a registration to My garage to check it again on this browser. Remove it there at
              any time.
            </p>
          </details>
        </div>
      </section>
    </>
  );
}
