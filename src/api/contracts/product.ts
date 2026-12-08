// Product contracts: GET /products, GET /products/:id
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
