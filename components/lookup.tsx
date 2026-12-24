'use client';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, CarFront, LoaderCircle, Trash2, X } from 'lucide-react';
import { normalise, sample, formatPlate } from '@/lib/vehicle';
import { plateOnly, type Snapshot } from '@/lib/report';

type Entry = { reg: string; sample: boolean };
type Lookup = {
  run: (reg: string) => void;
  showSample: () => void;
  openGarage: () => void;
  saved: Entry[];
  report: Snapshot | null;
  toggle: (entry: Entry) => void;
  warning: string;
};
type View = { kind: 'garage' } | { kind: 'loading'; reg: string };
const Context = createContext<Lookup | null>(null);
export function useLookup() {
  const value = useContext(Context);
  if (!value) throw Error('Missing lookup provider');
  return value;
}
const key = 'runthereg.garage.v1';
function readGarage(): Entry[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(data)
      ? data.filter(
          (e) =>
            e &&
            typeof e.reg === 'string' &&
            normalise(e.reg) === e.reg &&
            (e.sample === false || (e.sample === true && e.reg === sample.registration))
        )
      : [];
  } catch {
    return [];
  }
}
function same(a: Entry, b: Entry) {
  return a.reg === b.reg && a.sample === b.sample;
}

export function LookupProvider({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [report, setReport] = useState<Snapshot | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [saved, setSaved] = useState<Entry[]>([]);
  const [warning, setWarning] = useState('');
  useEffect(() => {
    function sync() {
      setSaved(readGarage());
    }
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    const dialog = ref.current;
    if (view && dialog) {
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      dialog.querySelector<HTMLElement>('h2')?.focus();
    } else dialog?.close();
  }, [view]);
  function close() {
    request.current?.abort();
    setWarning('');
    setView(null);
  }
  function toggle(entry: Entry) {
    const items = readGarage();
    const next = items.some((e) => same(e, entry))
      ? items.filter((e) => !same(e, entry))
      : [entry, ...items];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setSaved(next);
      setWarning('');
    } catch {
      setWarning('Your browser blocked local storage. Allow site storage to update My garage.');
    }
  }
  function showSample() {
    close();
    router.push('/report/sample');
  }
  async function run(reg: string) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setView({ kind: 'loading', reg });
    try {
      const response = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registration: reg }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(14000)]),
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      setReport(
        response.ok && data.vehicle?.registration === reg
          ? data
          : plateOnly(reg, data.error || 'unavailable')
      );
    } catch {
      if (controller.signal.aborted) return;
      setReport(plateOnly(reg, 'unavailable'));
    }
    close();
    if (path === '/report') window.scrollTo(0, 0);
    else router.push('/report');
  }
  const title = view?.kind === 'garage' ? 'My garage' : 'Registration check';
  return (
    <Context.Provider
      value={{
        run,
        showSample,
        saved,
        report,
        toggle,
        warning,
        openGarage: () => setView({ kind: 'garage' }),
      }}
    >
      {children}
      <dialog
        ref={ref}
        aria-labelledby="dialog-title"
        onCancel={close}
        onClick={(e) => {
          if (e.target === ref.current) close();
        }}
      >
        <div className="panel">
          <div className="panel-top">
            <h2 tabIndex={-1} id="dialog-title">
              {title}
            </h2>
            <button aria-label="Close" onClick={close}>
              <X />
            </button>
          </div>
          {warning && (
            <p role="alert" className="error">
              {warning}
            </p>
          )}
          {view?.kind === 'garage' && (
            <>
              <p>Saved on this browser. Open a registration to check it again.</p>
              {saved.map((e) => (
                <div key={e.reg + e.sample} className="saved">
                  <button className="recheck" onClick={() => (e.sample ? showSample() : run(e.reg))}>
                    <span className="reg">{formatPlate(e.reg)}</span>
                    {e.sample ? 'Sample' : 'Check'} <ArrowRight size={18} />
                  </button>
                  <button className="remove" aria-label={'Remove ' + e.reg} onClick={() => toggle(e)}>
                    <Trash2 size={19} />
                  </button>
                </div>
              ))}
              {!saved.length && (
                <div className="empty">
                  <CarFront size={48} />
                  <h3>No saved vehicles yet</h3>
                  <p>Run a check and select “Save to garage” to keep a registration here.</p>
                </div>
              )}
              <Link
                href="/"
                className="primary compact"
                onClick={() => {
                  close();
                  if (path === '/')
                    requestAnimationFrame(() =>
                      document.querySelector<HTMLInputElement>('.plate-input input')?.focus()
                    );
                }}
              >
                Check a car <ArrowRight size={18} />
              </Link>
            </>
          )}
          {view?.kind === 'loading' && (
            <div role="status" className="empty">
              <LoaderCircle className="spin" />
              Checking {formatPlate(view.reg)}…
            </div>
          )}
        </div>
      </dialog>
    </Context.Provider>
  );
}
