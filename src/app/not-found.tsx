import Link from "next/link";

export default function NotFound() {
  return (
    <main className="py-16 text-center">
      <h1 className="text-4xl font-bold text-slate-900">404</h1>
      <p className="mt-2 text-slate-600">That page does not exist.</p>
      <Link
        href="/"
        className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline"
      >
        Return to Catalog
      </Link>
    </main>
  );
}
