import { describe, it, expect, vi, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster } from "@/components/ui/Toaster";
import { SUCCESS_TOAST_MS, toast } from "@/components/ui/toast";

describe("toasts", () => {
  afterEach(() => vi.useRealTimers());

  it("announces success politely and hides it after a few seconds", () => {
    vi.useFakeTimers();
    render(<Toaster />);

    act(() => void toast.success("Order ORD-1 placed"));
    expect(screen.getByRole("status")).toHaveTextContent("Order ORD-1 placed");

    act(() => vi.advanceTimersByTime(SUCCESS_TOAST_MS));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("announces errors assertively and keeps them until dismissed", async () => {
    const user = userEvent.setup();
    render(<Toaster />);

    act(() => void toast.error("Payment failed"));
    expect(screen.getByRole("alert")).toHaveTextContent("Payment failed");

    await user.click(
      screen.getByRole("button", { name: "Dismiss notification" }),
    );
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });

  it("renders into document.body through a portal", () => {
    const { container } = render(
      <div style={{ overflow: "hidden" }}>
        <Toaster />
      </div>,
    );
    act(() => void toast.success("Hi"));
    expect(container).not.toHaveTextContent("Hi");
    expect(document.body).toHaveTextContent("Hi");
  });
});
