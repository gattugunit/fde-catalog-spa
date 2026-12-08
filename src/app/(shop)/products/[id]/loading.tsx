import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";

// Shown instantly while a product page that wasn't pre-built is rendered on
// the server for the first time (ISR), instead of a blank screen.
export default function ProductLoading() {
  return (
    <LoadingRegion
      label="Loading product"
      className="grid gap-8 md:grid-cols-2"
    >
      <Skeleton className="aspect-square w-full rounded-2xl" />
      <div className="space-y-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </LoadingRegion>
  );
}
