import { notFound } from "next/navigation";
import { catalogs } from "../../lib/catalogs";
import CatalogPage from "../../components/catalog-page";
export function generateStaticParams() {
  return Object.keys(catalogs).map(loai => ({ loai }));
}
export default async function Page({ params }: { params: Promise<{ loai: string }> }) {
  const { loai } = await params;
  if (!Object.hasOwn(catalogs,loai)) notFound();
  return <CatalogPage key={loai} slug={loai} catalog={catalogs[loai]} />;
}

