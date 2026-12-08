import type { Metadata } from "next";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";
import { OrdersPage } from "@/features/orders/OrdersPage";

export const metadata: Metadata = { title: "My Orders" };

export default function Page() {
  return (
    <ProtectedRoute>
      <OrdersPage />
    </ProtectedRoute>
  );
}
