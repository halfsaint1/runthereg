import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Privacy and vehicle data',
  description: 'How RunTheReg handles vehicle registrations and saves your garage on this browser.',
  alternates: { canonical: '/privacy' },
};
export default function Page() {
  return (
    <article className="prose">
      <Link href="/" className="inline">
        <ArrowLeft size={17} /> Car check
      </Link>
      <h1>Privacy & data</h1>
      <h2>Registration checks</h2>
      <p>
        RunTheReg sends the registration to its server in the body of a request. When connected, the
        server passes it to DVLA for vehicle details and DVSA for MOT history. When technical data is
        enabled, UK Vehicle Data also receives the registration to look up specifications and
        registration history. These services have their own data policies. Our application does not save
        a search history on the server. Hosting infrastructure may log connection details such as IP
        addresses.
      </p>
      <h2>My garage</h2>
      <p>
        If you save a vehicle, your browser stores its registration and whether it’s a sample until you
        remove the entry or clear this site’s data. Anyone using the same browser profile can see those
        registrations. Opening a saved registration requests a fresh check. The sample uses fictional
        data stored in the application.
      </p>
      <h2>PDF downloads and email</h2>
      <p>
        Read your report or download a PDF without sharing an email address. To email a copy, we send
        your address and the PDF to our delivery provider, Resend. We use a temporary hash of the address
        to limit repeated requests. Your report may contain registration and mileage information, so
        check the address before sending.
      </p>
      <p>
        Requesting a report does not sign you up for marketing. If you separately request driving tips
        and offers, we record the address, time and wording of that request for confirmation. We keep the
        vehicle details out of this list.
      </p>
      <h2>Other sites</h2>
      <p>
        GOV.UK links open a separate service. You enter the registration there yourself. Sponsored links
        are labelled, and we may earn a commission when you use them. The app does not send your
        registration to advertisers or include tracking pixels.
      </p>
    </article>
  );
}
