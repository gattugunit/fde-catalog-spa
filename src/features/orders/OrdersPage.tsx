"use client";

import { startTransition, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useCancelOrderMutation,
  useOrdersQuery,
} from "@/features/orders/hooks/useOrders";
import {
  ORDER_SORT_FIELDS,
  type Order,
  type OrderQuery,
  type OrderSortField,
} from "@/api/contracts";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";

const columnHelper = createColumnHelper<Order>();

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

const STATUS_STYLES: Record<Order["status"], string> = {
  processing: "bg-amber-50 text-amber-700 border-amber-200",
  shipped: "bg-sky-50 text-sky-700 border-sky-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

const PAGE_SIZE = 5;

// Code splitting within the route: most visits never cancel an order, so the
// dialog's code is fetched on demand. Hovering or focusing a Cancel button
// starts the download early, so it's usually ready by the time of the click.
const loadConfirmDialog = () =>
  import("@/components/ui/ConfirmDialog").then((m) => m.ConfirmDialog);
const ConfirmDialog = dynamic(loadConfirmDialog);

const isSortField = (id: string): id is OrderSortField =>
  (ORDER_SORT_FIELDS as readonly string[]).includes(id);

/** Table state (0-based pageIndex, column sorting) → API query (1-based page). */
function toOrderQuery(
  pagination: PaginationState,
  sorting: SortingState,
  q: string,
): OrderQuery {
  const [first] = sorting;
  const sortable = first && isSortField(first.id) ? first : undefined;
  return {
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    q,
    sort: sortable ? (sortable.id as OrderSortField) : "createdAt",
    dir: sortable ? (sortable.desc ? "desc" : "asc") : "desc",
  };
}

export function OrdersPage() {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });
  const [filter, setFilter] = useState("");
  // Don't hit the API on every keystroke: wait until typing pauses.
  const debouncedFilter = useDebounce(filter.trim(), 300);

  const query = toOrderQuery(pagination, sorting, debouncedFilter);
  const { data, isLoading, isFetching, isError, error, refetch } =
    useOrdersQuery(query);
  const orders = data?.items ?? [];

  const cancelOrder = useCancelOrderMutation();
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);

  const columns = useMemo(
    () => [
      columnHelper.accessor("id", {
        header: "Order ID",
        cell: (info) => (
          <span className="font-mono font-semibold text-slate-900">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("createdAt", {
        header: "Date Placed",
        cell: (info) => (
          <span className="text-slate-600">
            {dateFormatter.format(new Date(info.getValue()))}
          </span>
        ),
      }),
      columnHelper.accessor(
        (row) => row.items.map((i) => `${i.title} (x${i.quantity})`).join(", "),
        {
          id: "itemsSummary",
          header: "Items",
          enableSorting: false, // The API can't sort by a derived text column
          cell: (info) => (
            <span className="line-clamp-1 max-w-xs text-slate-700">
              {info.getValue()}
            </span>
          ),
        },
      ),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => {
          const status = info.getValue();
          return (
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[status]}`}
            >
              {status}
            </span>
          );
        },
      }),
      columnHelper.accessor("total", {
        header: "Total",
        cell: (info) => (
          <span className="font-semibold text-slate-900">
            {currencyFormatter.format(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) =>
          row.original.status === "processing" ? (
            <button
              type="button"
              onPointerEnter={() => void loadConfirmDialog()}
              onFocus={() => void loadConfirmDialog()}
              // A transition keeps the page on screen while the code loads
              onClick={() =>
                startTransition(() => setOrderToCancel(row.original))
              }
              aria-label={`Cancel order ${row.original.id}`}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
            >
              Cancel
            </button>
          ) : null,
      }),
    ],
    [],
  );

  const table = useReactTable({
    data: orders,
    columns,
    // "manual" = the server already filtered, sorted and sliced `data`; the
    // table just renders it. rowCount lets it work out the page count.
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    rowCount: data?.total ?? 0,
    state: { sorting, pagination },
    onSortingChange: (updater) => {
      setSorting(updater);
      setPagination((p) => ({ ...p, pageIndex: 0 })); // New order → back to page 1
    },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
  });

  const onFilterChange = (value: string) => {
    setFilter(value);
    setPagination((p) => ({ ...p, pageIndex: 0 })); // New results → back to page 1
  };

  if (isLoading) return <OrdersTableSkeleton />;

  if (isError) {
    return (
      <ErrorState
        title="Failed to load orders"
        message={error.message}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <section aria-labelledby="orders-heading" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 id="orders-heading" className="text-2xl font-bold text-slate-900">
            My Orders
          </h1>
          <p className="text-sm text-slate-600">
            Track past and active hardware orders.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <label htmlFor="order-search" className="sr-only">
            Filter orders
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="order-search"
            type="search"
            value={filter}
            onChange={(e) => onFilterChange(e.target.value)}
            placeholder="Filter by ID or product..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* `relative` keeps absolutely positioned children (the sr-only
          "Actions" header) inside this scroll box; without it they escape
          the clipping and make the whole page scroll sideways on phones. */}
      <div className="relative overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table
          aria-busy={isFetching}
          className={`w-full border-collapse text-left text-sm transition-opacity ${isFetching ? "opacity-60" : ""}`}
        >
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-600 uppercase">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                      className="px-4 py-3.5"
                    >
                      {header.isPlaceholder ? null : !header.column.getCanSort() ? (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-slate-900"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          <ArrowUpDown
                            className="h-3.5 w-3.5 text-slate-400"
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  No matching orders found.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/80">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3.5">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span>
            Page {pagination.pageIndex + 1} of{" "}
            {Math.max(table.getPageCount(), 1)} · {data?.total ?? 0} orders
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous orders page"
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next orders page"
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {orderToCancel && (
        <ConfirmDialog
          open
          title={`Cancel order ${orderToCancel.id}?`}
          description="The order hasn't shipped yet, so it can be cancelled. This can't be undone."
          confirmLabel="Cancel order"
          cancelLabel="Keep order"
          onCancel={() => setOrderToCancel(null)}
          onConfirm={() => {
            cancelOrder.mutate(orderToCancel.id);
            setOrderToCancel(null);
          }}
        />
      )}
    </section>
  );
}

function OrdersTableSkeleton() {
  return (
    <LoadingRegion label="Loading your orders" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
