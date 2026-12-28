// src/features/orders/__tests__/OrdersPage.test.tsx
import { describe, it, expect, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "@/test/mswServer";
import { renderWithProviders } from "@/test/renderWithProviders";
import { createOrder } from "@/mocks/db";
import { Toaster } from "@/components/ui/Toaster";
import { readSavedSession, saveTestSession } from "@/test/session";
import { OrdersPage } from "@/features/orders/OrdersPage";

/** Adds `count` orders on top of the seed order ORD-9041 (oldest). */
function seedExtraOrders(count: number) {
  for (let i = 1; i <= count; i++) {
    createOrder({
      total: i * 10,
      items: [
        {
          productId: "prod-4",
          title: `Mouse ${i}`,
          quantity: 1,
          price: i * 10,
        },
      ],
    });
  }
}

const dataRows = () =>
  within(screen.getByRole("table")).getAllByRole("row").slice(1);

describe("OrdersPage (server-side pagination)", () => {
  beforeEach(() => void saveTestSession());

  it("requests one page at a time and pages through the results", async () => {
    const user = userEvent.setup();
    seedExtraOrders(6); // 7 orders → 2 pages of 5
    const requested: string[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("/api/orders")) requested.push(request.url);
    });

    renderWithProviders(<OrdersPage />, { initialEntries: ["/orders"] });

    expect(
      await screen.findByText("Page 1 of 2 · 7 orders"),
    ).toBeInTheDocument();
    expect(dataRows()).toHaveLength(5);
    expect(dataRows()[0]).toHaveTextContent("Mouse 6"); // newest first
    expect(requested.at(-1)).toContain("page=1&pageSize=5");

    await user.click(screen.getByRole("button", { name: "Next orders page" }));

    expect(
      await screen.findByText("Page 2 of 2 · 7 orders"),
    ).toBeInTheDocument();
    await waitFor(() => expect(dataRows()).toHaveLength(2));
    expect(dataRows()[1]).toHaveTextContent("ORD-9041"); // oldest last
    expect(
      screen.getByRole("button", { name: "Next orders page" }),
    ).toBeDisabled();
    expect(requested.at(-1)).toContain("page=2");
    server.events.removeAllListeners();
  });

  it("filters on the server and resets to page 1", async () => {
    const user = userEvent.setup();
    seedExtraOrders(6);
    renderWithProviders(<OrdersPage />, { initialEntries: ["/orders"] });

    await screen.findByText("Page 1 of 2 · 7 orders");
    await user.click(screen.getByRole("button", { name: "Next orders page" }));
    await screen.findByText("Page 2 of 2 · 7 orders");

    await user.type(
      screen.getByRole("searchbox", { name: "Filter orders" }),
      "ORD-9041",
    );

    expect(
      await screen.findByText("Page 1 of 1 · 1 orders"),
    ).toBeInTheDocument();
    await waitFor(() => expect(dataRows()).toHaveLength(1));
    expect(dataRows()[0]).toHaveTextContent("ORD-9041");
  });

  it("shows an empty row when nothing matches", async () => {
    const user = userEvent.setup();
    renderWithProviders(<OrdersPage />, { initialEntries: ["/orders"] });
    await screen.findByText(/ORD-9041/);

    await user.type(
      screen.getByRole("searchbox", { name: "Filter orders" }),
      "nope",
    );

    expect(
      await screen.findByText("No matching orders found."),
    ).toBeInTheDocument();
  });

  it("sorts on the server and exposes aria-sort", async () => {
    const user = userEvent.setup();
    seedExtraOrders(2); // totals 10 and 20; seed order is 298
    renderWithProviders(<OrdersPage />, { initialEntries: ["/orders"] });
    await screen.findByText("Page 1 of 1 · 3 orders");

    // Numeric columns sort high→low first (TanStack's sortDescFirst default)
    await user.click(screen.getByRole("button", { name: "Total" }));
    const totalHeader = screen.getByRole("columnheader", { name: "Total" });
    expect(totalHeader).toHaveAttribute("aria-sort", "descending");
    await waitFor(() => expect(dataRows()[0]).toHaveTextContent("$298.00"));

    await user.click(screen.getByRole("button", { name: "Total" }));
    expect(totalHeader).toHaveAttribute("aria-sort", "ascending");
    await waitFor(() => expect(dataRows()[0]).toHaveTextContent("$10.00"));
    expect(dataRows()[2]).toHaveTextContent("$298.00");

    // The derived "Items" column isn't sortable, so it's plain text
    expect(
      screen.queryByRole("button", { name: "Items" }),
    ).not.toBeInTheDocument();
  });

  it("shows a skeleton, then an error with a working Try again", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(
        "*/api/orders",
        () =>
          HttpResponse.json(
            { message: "Database offline", code: "internal_error" },
            { status: 503 },
          ),
        { once: true },
      ),
    );
    renderWithProviders(<OrdersPage />, { initialEntries: ["/orders"] });

    expect(screen.getByRole("status")).toHaveTextContent("Loading your orders");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Failed to load orders");
    expect(alert).toHaveTextContent("Database offline");

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(/ORD-9041/)).toBeInTheDocument();
  });
});

describe("OrdersPage: cancel an order (optimistic update)", () => {
  beforeEach(() => void saveTestSession());

  const renderPage = () =>
    renderWithProviders(
      <>
        <OrdersPage />
        <Toaster />
      </>,
      { initialEntries: ["/orders"] },
    );

  /** A PATCH handler we can release by hand, to observe the in-flight UI. */
  function holdPatch(response: () => Response) {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.patch("*/api/orders/:id", async () => {
        await gate;
        return response();
      }),
    );
    return release;
  }

  it("only offers Cancel on orders that haven't shipped", async () => {
    seedExtraOrders(1);
    renderPage();
    await screen.findByText("Page 1 of 1 · 2 orders");

    const [processingRow, deliveredRow] = dataRows();
    expect(
      within(processingRow!).getByRole("button", { name: /cancel order/i }),
    ).toBeInTheDocument();
    expect(
      within(deliveredRow!).queryByRole("button", { name: /cancel order/i }),
    ).not.toBeInTheDocument();
  });

  it("asks for confirmation; Keep order / Escape close the dialog and restore focus", async () => {
    const user = userEvent.setup();
    seedExtraOrders(1);
    renderPage();
    await screen.findByText("Page 1 of 1 · 2 orders");
    const opener = screen.getByRole("button", { name: /^cancel order ORD-/i });

    await user.click(opener);
    // The dialog's code loads on demand, so wait for it: findBy, not getBy
    const dialog = await screen.findByRole("alertdialog", {
      name: /cancel order ORD-/i,
    });
    expect(dialog).toHaveAccessibleDescription(/can't be undone/i);
    // Focus starts on the safe choice, and Tab can't leave the dialog
    expect(
      within(dialog).getByRole("button", { name: "Keep order" }),
    ).toHaveFocus();
    await user.tab();
    expect(
      within(dialog).getByRole("button", { name: "Cancel order" }),
    ).toHaveFocus();
    await user.tab();
    expect(
      within(dialog).getByRole("button", { name: "Keep order" }),
    ).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();

    await user.click(opener);
    await user.click(await screen.findByRole("button", { name: "Keep order" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(dataRows()[0]).toHaveTextContent("processing");
  });

  it("shows 'cancelled' before the server answers, then confirms with a toast", async () => {
    const user = userEvent.setup();
    seedExtraOrders(1);
    renderPage();
    await screen.findByText("Page 1 of 1 · 2 orders");
    const orderId = dataRows()[0]!.textContent!.match(/ORD-\d+/)![0];
    const release = holdPatch(() =>
      HttpResponse.json({
        id: orderId,
        createdAt: "2026-12-01T00:00:00Z",
        status: "cancelled",
        total: 10,
        items: [],
      }),
    );

    await user.click(
      screen.getByRole("button", { name: `Cancel order ${orderId}` }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Cancel order" }),
    );

    // Server hasn't responded yet, but the UI already shows the result
    await waitFor(() => expect(dataRows()[0]).toHaveTextContent("cancelled"));
    expect(
      screen.queryByRole("button", { name: `Cancel order ${orderId}` }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    release();
    expect(
      await screen.findByText(`Order ${orderId} cancelled`),
    ).toBeInTheDocument();
  });

  it("rolls back and shows an error toast when the server refuses", async () => {
    const user = userEvent.setup();
    seedExtraOrders(1);
    renderPage();
    await screen.findByText("Page 1 of 1 · 2 orders");
    const orderId = dataRows()[0]!.textContent!.match(/ORD-\d+/)![0];
    const release = holdPatch(() =>
      HttpResponse.json(
        { message: "Order is already shipped" },
        { status: 409 },
      ),
    );

    await user.click(
      screen.getByRole("button", { name: `Cancel order ${orderId}` }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Cancel order" }),
    );
    await waitFor(() => expect(dataRows()[0]).toHaveTextContent("cancelled"));

    release();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      `Couldn't cancel ${orderId}: Order is already shipped`,
    );
    await waitFor(() => expect(dataRows()[0]).toHaveTextContent("processing"));
    expect(
      screen.getByRole("button", { name: `Cancel order ${orderId}` }),
    ).toBeInTheDocument();
  });
});

describe("OrdersPage with an expired access token", () => {
  it("refreshes silently, shows the orders and saves the new token", async () => {
    const expired = saveTestSession({ expired: true });
    renderWithProviders(<OrdersPage />, { initialEntries: ["/orders"] });

    expect(await screen.findByText(/ORD-9041/)).toBeInTheDocument();
    await waitFor(() => {
      const saved = readSavedSession();
      expect(saved?.accessToken).toMatch(/^fde-access\./);
      expect(saved?.accessToken).not.toBe(expired);
    });
  });

  it("signs the user out when the session can't be refreshed", async () => {
    server.use(
      http.post("*/api/auth/refresh", () =>
        HttpResponse.json({ message: "Session expired" }, { status: 401 }),
      ),
    );
    saveTestSession({ expired: true });
    renderWithProviders(<OrdersPage />, { initialEntries: ["/orders"] });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your session has expired. Please sign in again.",
    );
    await waitFor(() => expect(readSavedSession()).toBeNull());
  });
});
