'use client';
import { useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { normalise } from '@/lib/vehicle';
import { useLookup } from './lookup';

function UK() {
  return (
    <span className="country" aria-hidden="true">
      <svg viewBox="0 0 60 36" width="26" height="16">
        <path fill="#123989" d="M0 0h60v36H0z" />
        <path stroke="white" strokeWidth="7" d="m0 0 60 36m0-36L0 36" />
        <path stroke="#ec183b" strokeWidth="3" d="M0 -2 60 34M0 38 60 2" />
        <path stroke="white" strokeWidth="12" d="M30 0v36M0 18h60" />
        <path stroke="#ec183b" strokeWidth="7" d="M30 0v36M0 18h60" />
      </svg>
      UK
    </span>
  );
}

export function Search({ action }: { action: string }) {
  const { run, showSample } = useLookup();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  return (
    <>
      <form
        className="lookup"
        onSubmit={(e) => {
          e.preventDefault();
          const reg = normalise(input.current?.value);
          if (!reg) {
            setError('Enter a UK registration, for example AB12 CDE.');
            input.current?.focus();
            return;
          }
          setError('');
          run(reg);
        }}
      >
        <label className="plate-input">
          <UK />
          <input
            aria-label="UK registration number"
            autoComplete="off"
            placeholder="ENTER REG"
            maxLength={15}
            spellCheck={false}
            ref={input}
            autoCapitalize="characters"
            aria-invalid={!!error}
            aria-describedby={error ? 'reg-error' : undefined}
            onChange={() => setError('')}
          />
        </label>
        <button className="primary">
          {action} <ArrowRight size={23} strokeWidth={2.4} />
        </button>
      </form>
      {error && (
        <p className="error" role="alert" id="reg-error">
          {error}
        </p>
      )}
      <div className="benefits">
        <span>
          <Check />
          100% free
        </span>
        <span>
          <Check />
          No sign-up
        </span>
        <button onClick={showSample}>
          View sample report <ArrowUpRight />
        </button>
      </div>
    </>
  );
}
