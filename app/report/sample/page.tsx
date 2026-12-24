import { Report } from '@/components/report';
import '../report.css';

export const metadata = {
  title: 'Sample Volkswagen Golf report',
  robots: { index: false, follow: false },
};
export default function Page() {
  return <Report example />;
}
