import { notFound } from 'next/navigation';
import { tools } from '@/lib/tools';
import { Landing } from '@/components/home';

export const dynamicParams = false;
export function generateStaticParams() {
  return tools.map(({ slug }) => ({ slug }));
}
type Props = { params: Promise<{ slug: string }> };
async function getTool({ params }: Props) {
  const { slug } = await params;
  return tools.find((tool) => tool.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const tool = await getTool(props);
  return {
    title: tool.title,
    description: tool.description,
    alternates: { canonical: '/' + tool.slug },
  };
}
export default async function Page(props: Props) {
  return <Landing tool={await getTool(props)} />;
}
