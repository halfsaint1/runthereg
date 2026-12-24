'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CarFront, ChevronDown, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { tools } from '@/lib/tools';
import { useLookup } from './lookup';

export function Logo() {
  return (
    <Link href="/" className="brand" aria-label="RunTheReg home">
      <svg aria-hidden="true" viewBox="0 0 44 28" width="44" height="28">
        <path fill="currentColor" d="M0 27 13 1h5L5 27zm9 0L22 1h7L16 27zm11 0L33 1h11L31 27z" />
      </svg>
      <span>
        RunThe<b>Reg</b>
      </span>
    </Link>
  );
}

export function Header() {
  const path = usePathname();
  const { openGarage, saved } = useLookup();
  const [mobile, setMobile] = useState(false);
  const [more, setMore] = useState(false);
  const header = useRef<HTMLElement>(null);
  const close = () => {
    setMobile(false);
    setMore(false);
  };
  useEffect(() => {
    const outside = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, []);
  function link(href: string, name: string) {
    return (
      <Link key={href} href={href} onClick={close} aria-current={path === href ? 'page' : undefined}>
        {name}
      </Link>
    );
  }
  return (
    <header
      ref={header}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      <div
        className="wrap top"
        onClick={(e) => {
          if ((e.target as Element).closest('.brand')) close();
        }}
      >
        <Logo />
        <nav aria-label="Main" id="main-nav" className={mobile ? 'expanded' : ''}>
          {link('/', 'Car check')}
          {link('/mot-history', 'MOT history')}
          {link('/car-tax-check', 'Tax check')}
          <div className="dropdown">
            <button onClick={() => setMore(!more)} aria-expanded={more}>
              Tools <ChevronDown size={15} />
            </button>
            {more && (
              <div className="options">
                {tools.map((t) => link('/' + t.slug, t.name))}
                {link('/fuel-cost', 'Fuel cost calculator')}
              </div>
            )}
          </div>
          {link('/guides', 'Guides')}
        </nav>
        <div className="actions">
          <button
            className="garage-btn"
            onClick={() => {
              close();
              openGarage();
            }}
          >
            <CarFront size={21} /> My garage {saved.length > 0 && <span>{saved.length}</span>}
          </button>
          <button
            aria-expanded={mobile}
            aria-controls="main-nav"
            aria-label={mobile ? 'Close menu' : 'Open menu'}
            className="hamburger"
            onClick={() => {
              setMobile(!mobile);
              setMore(false);
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
