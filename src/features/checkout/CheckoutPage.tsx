"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowLeft,
  PlusCircle,
  X,
} from "lucide-react";
import {
  useCartStore,
  selectTotalPrice,
} from "@/features/cart/store/useCartStore";
import { useAuth } from "@/features/auth/AuthContext";
import { toast } from "@/components/ui/toast";
import { useCreateOrderMutation } from "@/features/orders/hooks/useOrders";
import { CheckoutFormSchema, type CheckoutFormValues } from "./checkoutSchema";

export function CheckoutPage() {
  const router = useRouter();
  const { user, isAuthenticated, login } = useAuth();

  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const totalPrice = useCartStore(selectTotalPrice);

  const createOrder = useCreateOrderMutation();

  const {
    register,
    control,
    handleSubmit,
    getFieldState,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(CheckoutFormSchema),
    defaultValues: {
      fullName: user?.name ?? "",
      email: user?.email ?? "",
      address: "",
      city: "",
      postalCode: "",
      paymentMethod: "card",
      deliveryNotes: [],
    },
  });

  // defaultValues are read once, on the first render. On a full page load
  // that render happens before the saved session is read (hydration), so
  // fill in the user's details when they arrive, unless the user has
  // already typed something there.
  useEffect(() => {
    if (!user) return;
    if (!getFieldState("fullName").isDirty) {
      resetField("fullName", { defaultValue: user.name });
    }
    if (!getFieldState("email").isDirty) {
      resetField("email", { defaultValue: user.email });
    }
  }, [user, getFieldState, resetField]);

  const { fields, append, remove } = useFieldArray({
    control,
    name: "deliveryNotes",
  });

  const onSubmit = async () => {
    if (!isAuthenticated) {
      await login("mohit@fde.dev");
    }

    try {
      const order = await createOrder.mutateAsync({
        idempotencyKey: crypto.randomUUID(),
        total: totalPrice,
        items: items.map((item) => ({
          productId: item.product.id,
          title: item.product.title,
          quantity: item.quantity,
          price: item.product.price,
        })),
      });

      clearCart();
      toast.success(`Order ${order.id} placed`);
      router.push("/orders");
    } catch {
      // Error is surfaced via createOrder.isError — no rethrow needed
    }
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <ShoppingBag
          className="mx-auto h-10 w-10 text-slate-400"
          aria-hidden="true"
        />
        <h1 className="mt-3 text-xl font-bold text-slate-900">
          Your cart is empty
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Add hardware from the catalog before checking out.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left Column: Checkout Form (7 cols) */}
      <section aria-labelledby="checkout-heading" className="lg:col-span-7">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div>
            <h1
              id="checkout-heading"
              className="text-xl font-bold text-slate-900"
            >
              Shipping & Checkout
            </h1>
            <p className="text-sm text-slate-600">
              {isAuthenticated
                ? `Ordering as ${user?.email}`
                : "You will be signed in automatically as Mohit when placing your order."}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="fullName"
                className="block text-sm font-medium text-slate-700"
              >
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={
                  errors.fullName ? "fullName-error" : undefined
                }
                {...register("fullName")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.fullName && (
                <p
                  id="fullName-error"
                  role="alert"
                  className="mt-1 text-xs text-red-600"
                >
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
                {...register("email")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.email && (
                <p
                  id="email-error"
                  role="alert"
                  className="mt-1 text-xs text-red-600"
                >
                  {errors.email.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="address"
              className="block text-sm font-medium text-slate-700"
            >
              Street Address
            </label>
            <input
              id="address"
              type="text"
              aria-invalid={Boolean(errors.address)}
              aria-describedby={errors.address ? "address-error" : undefined}
              {...register("address")}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errors.address && (
              <p
                id="address-error"
                role="alert"
                className="mt-1 text-xs text-red-600"
              >
                {errors.address.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="city"
                className="block text-sm font-medium text-slate-700"
              >
                City
              </label>
              <input
                id="city"
                type="text"
                aria-invalid={Boolean(errors.city)}
                aria-describedby={errors.city ? "city-error" : undefined}
                {...register("city")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.city && (
                <p
                  id="city-error"
                  role="alert"
                  className="mt-1 text-xs text-red-600"
                >
                  {errors.city.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="postalCode"
                className="block text-sm font-medium text-slate-700"
              >
                Postal Code
              </label>
              <input
                id="postalCode"
                type="text"
                aria-invalid={Boolean(errors.postalCode)}
                aria-describedby={
                  errors.postalCode ? "postalCode-error" : undefined
                }
                {...register("postalCode")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.postalCode && (
                <p
                  id="postalCode-error"
                  role="alert"
                  className="mt-1 text-xs text-red-600"
                >
                  {errors.postalCode.message}
                </p>
              )}
            </div>
          </div>

          {/* Field Array: Dynamic Delivery Instructions */}
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                Delivery Instructions (Optional)
              </span>
              <button
                type="button"
                onClick={() => append({ note: "" })}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Add Instruction
              </button>
            </div>

            {fields.map((field, index) => (
              <div key={field.id} className="flex items-start gap-2">
                <div className="flex-1">
                  <label htmlFor={`note-${index}`} className="sr-only">
                    Delivery instruction {index + 1}
                  </label>
                  <input
                    id={`note-${index}`}
                    type="text"
                    placeholder="e.g., Leave with building security"
                    {...register(`deliveryNotes.${index}.note`)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  {errors.deliveryNotes?.[index]?.note && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {errors.deliveryNotes[index]?.note?.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  aria-label={`Remove instruction ${index + 1}`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          {createOrder.isError && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              Order failed: {createOrder.error.message}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || createOrder.isPending}
            className="w-full rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {createOrder.isPending
              ? "Placing Order..."
              : `Place Order ($${totalPrice})`}
          </button>
        </form>
      </section>

      {/* Right Column: Cart Summary (5 cols) */}
      <aside aria-labelledby="cart-summary-heading" className="lg:col-span-5">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2
            id="cart-summary-heading"
            className="text-lg font-bold text-slate-900"
          >
            Order Summary
          </h2>

          <ul className="divide-y divide-slate-100">
            {items.map(({ product, quantity }) => (
              <li
                key={product.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {product.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    ${product.price} each
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${product.title}`}
                    onClick={() => updateQuantity(product.id, quantity - 1)}
                    className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="w-6 text-center text-sm font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${product.title}`}
                    onClick={() => updateQuantity(product.id, quantity + 1)}
                    className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${product.title} from cart`}
                    onClick={() => removeItem(product.id)}
                    className="ml-1 rounded p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>${totalPrice}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
