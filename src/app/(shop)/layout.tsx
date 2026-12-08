// Nested layout for the "(shop)" route group. The parentheses keep "shop" out
// of the URL: /cart, not /shop/cart. /login lives outside this group, so it
// renders without the store header.
import { SiteHeader } from "@/components/ui/SiteHeader";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
