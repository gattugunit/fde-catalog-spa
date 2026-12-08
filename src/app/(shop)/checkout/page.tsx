import type { Metadata } from "next";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";
import { CheckoutPage } from "@/features/checkout/CheckoutPage";

export const metadata: Metadata = { title: "Checkout" };

// Placing an order needs an account, so checkout sits behind the same guard
// as /orders. The cart itself stays available to guests.
export default function Page() {
  return (
    <ProtectedRoute>
      <CheckoutPage />
    </ProtectedRoute>
  );
}
