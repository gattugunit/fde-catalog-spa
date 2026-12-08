// "/products/:id" — statically generated (SSG) at build time, refreshed by ISR.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductById, getProducts } from "@/server/catalog";
import { ProductDetail } from "@/features/catalog/components/ProductDetail";

type Props = { params: Promise<{ id: string }> };

// SSG: pre-render one HTML page per product during `next build`.
export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ id: p.id }));
}

// ISR: serve the static page, but regenerate it in the background at most
// once an hour so price or stock changes show up without a redeploy.
export const revalidate = 3600;

// Per-page SEO: <title>, description and Open Graph image for link previews.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductById((await params).id);
  if (!product) return { title: "Product not found" };
  return {
    title: product.title,
    description: product.description,
    openGraph: {
      title: product.title,
      description: product.description,
      images: [{ url: product.imageUrl }],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProductById((await params).id);
  if (!product) notFound(); // Renders src/app/not-found.tsx with a 404 status
  return <ProductDetail product={product} />;
}
