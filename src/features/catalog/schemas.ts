import { z } from "zod";

export const CategorySchema = z.enum([
  "electronics",
  "workspace",
  "audio",
  "accessories",
]);
export type Category = z.infer<typeof CategorySchema>;

export const ProductSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string(),
  price: z.number().positive(),
  category: CategorySchema,
  rating: z.number().min(0).max(5),
  stock: z.number().int().nonnegative(),
  imageUrl: z.string().url(),
});

export type Product = z.infer<typeof ProductSchema>;
export const ProductListSchema = z.array(ProductSchema);

export const OrderSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  status: z.enum(["processing", "shipped", "delivered"]),
  total: z.number().positive(),
  items: z.array(
    z.object({
      productId: z.string(),
      title: z.string(),
      quantity: z.number().int().positive(),
      price: z.number().positive(),
    }),
  ),
});

export type Order = z.infer<typeof OrderSchema>;
