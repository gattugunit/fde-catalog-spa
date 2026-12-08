// "/" — Server Component. Runs at build time (static), reads products straight
// from the data layer (no HTTP round trip), and hands them to the interactive
// client catalog as its initial TanStack Query data.
import { getProducts } from "@/server/catalog";
import { CatalogPage } from "@/features/catalog/CatalogPage";

export default async function HomePage() {
  const products = await getProducts();
  return <CatalogPage initialProducts={products} />;
}
