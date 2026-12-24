'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  CalendarCheck,
  Check,
  CirclePoundSterling,
  Copy,
  Download,
  ExternalLink,
  Gauge,
  Mail,
  Send,
  CarFront,
  Cog,
  ChartNoAxesCombined,
  ClipboardCheck,
  Fuel,
  Ruler,
  Armchair,
  FileText,
  ListChecks,
  History,
  ChevronDown,
  type LucideIcon,
  ArrowDownRight,
  CircleCheck,
  CircleX,
  CalendarDays,
} from 'lucide-react';
import { logoWidth, stripes, runThe, reg } from '@/lib/wordmark';
import { useLookup } from './lookup';
import { formatPlate, gov, sample, type Vehicle } from '@/lib/vehicle';
import {
  date,
  number,
  reportData,
  sampleDisclaimer,
  checks,
  plateNote,
  mileageWarning,
  type Snapshot,
} from '@/lib/report';

function useDelivery(data: Snapshot) {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState('');
  const [showAtTop, setShowAtTop] = useState(false);
  const [status, setStatus] = useState('');
  const [settings, setSettings] = useState<{ email: boolean; marketing: boolean }>();
  useEffect(() => {
    fetch('/api/report', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setSettings)
      .catch(() => setSettings({ email: false, marketing: false }));
  }, []);
  async function deliver(e?: FormEvent<HTMLFormElement>, fromTop = false) {
    e?.preventDefault();
    const marketing = e ? new FormData(e.currentTarget).has('marketing') : false;
    const method = e ? 'email' : 'download';
    setShowAtTop(fromTop);
    setStatus('');
    setPending(method);
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method,
          ...(e ? { email: email.trim(), marketing } : {}),
          ...(data.vehicle.sample
            ? { sample: true }
            : data.ticket
              ? { ticket: data.ticket }
              : { registration: data.vehicle.registration }),
        }),
        signal: AbortSignal.timeout(22000),
      });
      if (!res.ok) {
        setStatus(
          res.status === 429
            ? 'Please wait a minute before trying again.'
            : res.status === 410
              ? 'Report expired. Run a new check to get a fresh PDF.'
              : res.status === 400
                ? 'Check the email address and try again.'
                : e
                  ? 'The email could not be sent. You can still download the PDF.'
                  : 'The PDF is unavailable. Please try again.'
        );
      } else if (e) {
        const answer = await res.json();
        setStatus(
          'Report queued for delivery. Check your inbox or spam folder.' +
            (answer.optInFailed ? ' Your marketing request could not be recorded.' : '')
        );
      } else {
        const url = URL.createObjectURL(await res.blob());
        const link = document.createElement('a');
        link.href = url;
        link.download = 'RunTheReg-' + data.vehicle.registration + '.pdf';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        setStatus('PDF download started.');
      }
    } catch {
      setStatus('Connection interrupted. Please try again.');
    } finally {
      setPending('');
    }
  }
  return { showAtTop, deliver, email, setEmail, status, pending, settings };
}
function Delivery({ data, delivery }: { data: Snapshot; delivery: ReturnType<typeof useDelivery> }) {
  const { deliver, email, setEmail, status, pending, settings } = delivery;
  return (
    <section className="delivery" id="pdf">
      <div className="pdf-cover" aria-hidden="true">
        <div className="pdf-page">
          <div className="pdf-banner">
            <svg viewBox={'0 0 ' + logoWidth + ' 103'} width="100" height="16">
              <path d={stripes} fill="#ffda25" />
              <path d={runThe} fill="white" />
              <path d={reg} fill="#ffda25" />
            </svg>
            <b data-plate={formatPlate(data.vehicle.registration)} />
          </div>
          <strong>
            {data.reason
              ? 'Plate information'
              : data.vehicle.sample
                ? 'Sample vehicle report'
                : 'Vehicle report'}
          </strong>
          <div className="preview-lines" />
        </div>
      </div>
      <h2>Keep a copy</h2>
      <p className="pdf-copy">
        {data.reason
          ? 'Download your plate information and official links.'
          : 'Save all available records and the buyer’s checklist in one PDF.'}
      </p>
      <button className="primary" disabled={!data.checked || !!pending} onClick={() => deliver()}>
        <Download size={19} />
        {pending === 'download' ? 'Preparing…' : 'Save PDF copy'}
      </button>
      {settings?.email && (
        <form onSubmit={deliver}>
          <label htmlFor="delivery-email">
            <Mail size={17} /> Email me a copy
          </label>
          <input
            id="delivery-email"
            type="email"
            maxLength={254}
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
            disabled={!settings?.email}
          />
          {settings?.marketing && (
            <label className="opt-in">
              <input type="checkbox" name="marketing" /> I’d also like occasional driving tips and offers
              from RunTheReg.
            </label>
          )}
          <button className="outline" disabled={!!pending || !settings?.email}>
            {pending === 'email' ? 'Sending…' : 'Send PDF'}
            <Send size={16} />
          </button>
          <small>
            We use your email to deliver this report. <Link href="/privacy">Privacy</Link>
          </small>
        </form>
      )}
      <p role="status">{!delivery.showAtTop && status}</p>
    </section>
  );
}

function Mileage({ v }: { v: Vehicle }) {
  const { rows, drop, distance, annual } = reportData(v);
  if (!rows.length) return <p>No odometer readings available.</p>;
  const max = Math.max(1, ...rows.map((r) => r.miles));
  const start = Date.parse(rows[0].date),
    span = Date.parse(rows.at(-1)!.date) - start;
  const points = rows.map((row, i) => ({
    x: 12 + 576 * (span ? (Date.parse(row.date) - start) / span : i / Math.max(1, rows.length - 1)),
    y: 150 - (row.miles / max) * 135,
  }));
  const line = points.map((p) => p.x + ',' + p.y).join(' ');
  return (
    <>
      <div className="trend">
        <div className="trend-title">
          <strong>{number(rows.at(-1)!.miles)} mi</strong>
          <span>Latest reading</span>
        </div>
        <svg
          viewBox="0 0 600 165"
          role="img"
          aria-label="Recorded odometer readings in miles over time. Values listed below."
        >
          {[15, 60, 105, 150].map((y) => (
            <path key={y} d={'M12 ' + y + 'H588'} stroke="#444851" strokeDasharray="4 5" />
          ))}
          <defs>
            <linearGradient id="area" x2="0" y2="1">
              <stop stopColor="#ffda25" stopOpacity=".24" />
              <stop offset="1" stopColor="#ffda25" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points={'12,150 ' + line + ' ' + points.at(-1)!.x + ',150'} fill="url(#area)" />
          <polyline points={line} stroke="#ffda25" strokeWidth="3" fill="none" strokeLinejoin="round" />
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="5" stroke="#15181d" strokeWidth="2" fill="#ffda25">
              <title>
                {date(rows[i].date)} · {number(rows[i].miles)} miles
              </title>
            </circle>
          ))}
        </svg>
        <div>
          <span>{date(rows[0].date)}</span>
          <span>{rows.length} readings · miles</span>
          <span>{date(rows.at(-1)?.date)}</span>
        </div>
      </div>
      {distance !== undefined && (
        <div className="mileage-summary">
          <span>
            Between readings <b>{number(distance)} mi</b>
          </span>
          {annual !== undefined && (
            <span>
              Average per year <b>{number(annual)} mi</b>
            </span>
          )}
        </div>
      )}
      {drop && <p className="error">{mileageWarning}</p>}
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Odometer</th>
            <th>Change (mi)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const delta = i ? row.miles - rows[i - 1].miles : 0;
            return (
              <tr key={i}>
                <td>{date(row.date)}</td>
                <td>
                  {number(row.value)} {row.unit}
                </td>
                <td>{i ? (delta > 0 ? '+' : '') + number(delta) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        Changes use miles, with kilometre readings converted. The latest test reading may differ from
        today’s mileage.
      </p>
    </>
  );
}

function Official({ reg }: { reg: string }) {
  const [text, setText] = useState('Copy registration');
  return (
    <section className="official-report">
      <h2>Check on GOV.UK</h2>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(reg);
            setText('Copied');
          } catch {
            setText('Copy manually · ' + reg);
          }
        }}
      >
        <Copy size={16} />
        {text}
      </button>
      <a href={gov.mot} target="_blank" rel="noreferrer">
        MOT history <ExternalLink size={16} />
      </a>
      <a href={gov.recalls} target="_blank" rel="noreferrer">
        Safety recalls <ExternalLink size={16} />
      </a>
      <a href={gov.tax} target="_blank" rel="noreferrer">
        Vehicle tax & details <ExternalLink size={16} />
      </a>
    </section>
  );
}

export function Report({ example = false }: { example?: boolean }) {
  const { report } = useLookup();
  const [checked, setChecked] = useState('');
  useEffect(() => setChecked(new Date().toISOString()), []);
  const data = example ? { vehicle: sample, checked } : report;
  if (!data)
    return (
      <div className="wrap sheet">
        <h1>Check a vehicle</h1>
        <p>
          For privacy, your vehicle report is only available in the original session. Run a new check to
          see the latest records.
        </p>
        <Link className="inline" href="/">
          Start a check
        </Link>
      </div>
    );
  return <Sheet key={data.vehicle.registration + data.checked} data={data} />;
}

const sectionIcons: Record<string, LucideIcon> = {
  vehicle: CarFront,
  engine: Cog,
  fuel: Fuel,
  registration: FileText,
  plates: History,
  dimensions: Ruler,
  body: Armchair,
};
function Fields({ fields }: { fields: [string, string][] }) {
  return (
    <dl>
      {fields.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function Emissions({ value }: { value: number }) {
  if (!Number.isFinite(value) || value < 0) return null;
  const scale = Math.max(300, Math.ceil(value / 100) * 100);
  return (
    <figure className="co2-scale">
      <figcaption>
        CO₂ per kilometre <strong>{number(value)} g/km</strong>
      </figcaption>
      <div aria-hidden="true">
        <i style={{ left: (100 * value) / scale + '%' }} />
      </div>
      <div aria-hidden="true">
        {[0, 1, 2, 3, 4].map((n) => (
          <span key={n}>{(n * scale) / 4}</span>
        ))}
      </div>
    </figure>
  );
}
function Sheet({ data }: { data: Snapshot }) {
  const { vehicle: v, reason } = data;
  const { run, saved, toggle, warning } = useLookup();
  const delivery = useDelivery(data);
  const { tests, plateFields, latest, passed, failed, groups, passRate, advisories, source } =
    reportData(v);
  const entry = { reg: v.registration, sample: !!v.sample };
  const exists = saved.some((e) => e.reg === entry.reg && e.sample === entry.sample);
  const sectionLinks = [
    ...(reason
      ? [['plate', 'Registration details']]
      : [...groups.map((g) => [g.id, g.title]), ['mileage', 'Mileage history'], ['mot', 'MOT history']]),
    ['coverage', 'Buyer’s checklist'],
    ['pdf', 'Keep a copy'],
  ];
  const index = sectionLinks.map(([id, label], i) => (
    <a key={id} href={'#' + id}>
      <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
      {label}
      <ArrowDownRight size={16} />
    </a>
  ));
  const statuses = [
    {
      label: 'MOT status',
      icon: CalendarCheck,
      positive: v.mot?.toLowerCase() === 'valid',
      value: v.mot,
      meta: 'Expiry · ' + date(v.expiry),
    },
    {
      label: 'Vehicle tax',
      icon: CirclePoundSterling,
      positive: v.tax?.toLowerCase() === 'taxed',
      value: v.tax,
      meta: 'Due · ' + date(v.due),
    },
    {
      label: 'Latest mileage',
      icon: Gauge,
      value: latest ? number(latest.value) + ' ' + latest.unit : null,
      meta: latest ? 'Recorded ' + date(latest.date) : 'No reading returned',
    },
  ];
  return (
    <article className="wrap sheet">
      <div className="sheet-controls">
        <Link href="/">
          <ArrowLeft size={17} /> New check
        </Link>
        <button
          disabled={!data.checked}
          onClick={() => toggle(entry)}
          aria-pressed={exists}
          title={exists ? 'Remove from My garage' : 'Save this registration'}
        >
          {exists ? <Check size={17} /> : <Bookmark size={17} />}
          {exists ? 'Saved to garage' : 'Save to garage'}
        </button>
        <button
          className="primary get-pdf"
          disabled={!data.checked || !!delivery.pending}
          onClick={() => delivery.deliver(undefined, true)}
        >
          <Download size={17} />
          {delivery.pending === 'download' ? 'Preparing…' : 'Download PDF'}
        </button>
      </div>
      {delivery.status && delivery.showAtTop && (
        <p role="status" className="download-status">
          {delivery.status}
        </p>
      )}
      {warning && (
        <p className="error" role="alert">
          {warning}
        </p>
      )}
      <div className="report-cover">
        <div className={'sheet-title ' + (v.sample ? 'golf-cover' : 'road-cover')}>
          <div className="cover-copy">
            <div className="report-meta">
              <strong>
                {v.sample ? 'Sample report' : reason ? 'Registration check' : 'Vehicle report'}
              </strong>
              <span>
                <CalendarDays size={15} />
                {data.checked ? date(data.checked) : 'Today'}
              </span>
            </div>
            <h1>{reason ? 'Number plate report' : [v.make, v.model].filter(Boolean).join(' ')}</h1>
            <strong className="reg">{formatPlate(v.registration)}</strong>
            <p>{v.sample ? sampleDisclaimer : reason ? 'Plate information only' : source}</p>
          </div>
        </div>
        {!reason && (
          <div className="summary-band">
            {statuses.map(({ label, icon: Icon, value, meta, positive }) => (
              <div key={label}>
                <Icon size={25} strokeWidth={1.65} />
                <div>
                  <span>{label}</span>
                  <strong>
                    {value || 'Unavailable'}
                    {positive && <CircleCheck size={20} />}
                  </strong>
                  <small>{meta}</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <details className="mobile-index report-index">
        <summary>
          In this report <ChevronDown size={19} />
        </summary>
        {index}
      </details>
      <div className="sheet-body">
        <div className="report-main">
          {reason ? (
            <section id="plate">
              <h2>
                <CalendarDays />
                Registration details
              </h2>
              <Fields fields={plateFields} />
              <p>{plateNote}</p>
              <p>
                {reason === 'not-found'
                  ? 'No matching vehicle found. Check the registration and try again.'
                  : reason === 'busy'
                    ? 'Too many checks at once. Try again shortly.'
                    : 'Live records are unavailable here. Use GOV.UK to check this registration directly.'}
              </p>
              <div className="retry">
                <button onClick={() => run(v.registration)}>Try again</button>
                <Link href="/report/sample">View sample report</Link>
              </div>
              <Official reg={v.registration} />
            </section>
          ) : (
            <>
              {groups.map((group) => {
                const Icon = sectionIcons[group.id];
                return (
                  <section key={group.id} id={group.id}>
                    <h2>
                      <Icon />
                      {group.title}
                    </h2>
                    <Fields fields={group.fields} />
                    {group.id === 'fuel' && v.emissions && <Emissions value={Number(v.emissions)} />}
                    {group.id === 'plates' && <p>{plateNote}</p>}
                  </section>
                );
              })}
              <section id="mileage">
                <h2>
                  <ChartNoAxesCombined />
                  Mileage history
                </h2>
                <Mileage v={v} />
              </section>
              <section id="mot">
                <h2>
                  <ClipboardCheck />
                  MOT history
                </h2>
                {tests.length ? (
                  <>
                    <div className="mot-total">
                      <strong>{tests.length} tests</strong>
                      <span>
                        <CircleCheck size={16} />
                        {passed} passed
                      </span>
                      <span>
                        <CircleX size={16} />
                        {failed} failed
                      </span>
                      {passRate !== undefined && <span>{passRate}% pass rate</span>}
                      <span>
                        {advisories} {advisories === 1 ? 'advisory' : 'advisories'}
                      </span>
                    </div>
                    {tests.map((test, i) => (
                      <div
                        key={i}
                        className={'test-entry ' + (test.result === 'FAILED' ? 'flagged' : '')}
                      >
                        <h3>
                          <span
                            className={
                              test.result === 'PASSED'
                                ? 'passed'
                                : test.result === 'FAILED'
                                  ? 'failed'
                                  : ''
                            }
                          >
                            {test.result}
                          </span>
                          {date(test.date)}
                          <span>
                            {test.reading !== undefined && test.unit
                              ? number(test.reading) + ' ' + test.unit
                              : '—'}
                          </span>
                        </h3>
                        {test.expiry && <p>Expiry · {date(test.expiry)}</p>}
                        {test.notes.length ? (
                          test.notes.map((n, j) => (
                            <p key={j}>
                              <strong>{n.category}</strong> · {n.text}
                            </p>
                          ))
                        ) : (
                          <p>No defect details returned.</p>
                        )}
                      </div>
                    ))}
                  </>
                ) : (
                  <p>{v.tests ? 'No tests were returned.' : 'Test history unavailable.'}</p>
                )}
              </section>
            </>
          )}
          <section id="coverage">
            <h2>
              <ListChecks />
              Buyer’s checklist
            </h2>
            <p>These checks are outside this report. Here’s what to ask for before you buy.</p>
            <dl className="buyer-checks">
              {checks.map(([title, advice]) => (
                <div key={title}>
                  <dt>
                    {title}
                    <small>Not checked</small>
                  </dt>
                  <dd>{advice}</dd>
                </div>
              ))}
            </dl>
            <Link className="inline" href="/guides">
              Read the used car guide <ArrowDownRight size={16} />
            </Link>
          </section>
        </div>
        <aside>
          <Delivery data={data} delivery={delivery} />
          {!reason && !v.sample && <Official reg={v.registration} />}
          <div role="navigation" className="report-index" aria-label="Report sections">
            <h2>In this report</h2>
            {index}
          </div>
        </aside>
      </div>
    </article>
  );
}
