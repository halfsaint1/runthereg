import type { Metadata } from 'next';
import Link from 'next/link';
import '@fontsource-variable/saira';
import '@fontsource/barlow-condensed/latin-700.css';
import './global.css';
import { Header, Logo } from '@/components/header';
import { LookupProvider } from '@/components/lookup';
import { home } from '@/lib/tools';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: home.title + ' | RunTheReg', template: '%s | RunTheReg' },
  description: home.description,
  robots: process.env.SITE_URL ? { index: true, follow: true } : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <LookupProvider>
          <Header />
          <main id="main">{children}</main>
        </LookupProvider>
        <footer>
          <div className="wrap foot">
            <Logo />
            <Link href="/guides">Driver guides</Link>
            <Link href="/fuel-cost">Fuel calculator</Link>
            <Link href="/privacy">Privacy & data</Link>
            <span>© {new Date().getFullYear()} RunTheReg</span>
          </div>
          <p className="wrap">
            RunTheReg is an independent service. We’re unaffiliated with DVLA, DVSA or GOV.UK.
          </p>
        </footer>
      </body>
    </html>
  );
}
