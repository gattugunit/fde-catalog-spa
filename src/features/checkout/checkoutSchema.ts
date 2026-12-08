import { z } from "zod";

export const CheckoutFormSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  address: z.string().min(5, "Street address is required"),
  city: z.string().min(2, "City is required"),
  postalCode: z
    .string()
    .regex(/^[0-9]{5,6}$/, "Enter a valid 5 or 6 digit postal code"),
  paymentMethod: z.enum(["card", "upi"]),
  // Field array requirement from Week 3 syllabus
  deliveryNotes: z.array(
    z.object({
      note: z.string().min(3, "Note must be at least 3 characters"),
    }),
  ),
});

export type CheckoutFormValues = z.infer<typeof CheckoutFormSchema>;
