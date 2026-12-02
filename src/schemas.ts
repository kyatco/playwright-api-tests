import { z } from 'zod';

// Response contracts for the Toolshop API. `.passthrough()` allows extra fields
// so tests fail on breaking changes (missing/renamed/wrong-typed fields), not on additions.

export const BrandSchema = z.object({ id: z.string(), name: z.string(), slug: z.string() }).passthrough();

export const CategorySchema = z
  .object({ id: z.string(), name: z.string(), slug: z.string(), parent_id: z.string().nullable().optional() })
  .passthrough();

export type CategoryNode = z.infer<typeof CategorySchema> & { sub_categories: CategoryNode[] };
export const CategoryTreeSchema: z.ZodType<CategoryNode[]> = z.array(
  CategorySchema.extend({ sub_categories: z.lazy(() => CategoryTreeSchema) }),
);

export const ProductSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1),
    description: z.string(),
    price: z.number().positive(),
    in_stock: z.boolean(),
    is_rental: z.boolean(),
    category: z.object({ id: z.string(), name: z.string() }).passthrough(),
    brand: z.object({ id: z.string(), name: z.string() }).passthrough(),
    product_image: z.object({ file_name: z.string() }).passthrough(),
  })
  .passthrough();

export const PaginatedProductsSchema = z
  .object({
    current_page: z.number().int().positive(),
    last_page: z.number().int().positive(),
    per_page: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    data: z.array(ProductSchema),
  })
  .passthrough();

export const LoginResponseSchema = z.object({
  access_token: z.string().min(20),
  token_type: z.string(),
  expires_in: z.number().positive(),
});

export const UserSchema = z
  .object({
    id: z.string(),
    first_name: z.string(),
    last_name: z.string(),
    email: z.string().email(),
  })
  .passthrough();

export const CartSchema = z
  .object({
    id: z.string(),
    cart_items: z.array(
      z
        .object({
          id: z.string(),
          quantity: z.number().int().positive(),
          product_id: z.string(),
          product: ProductSchema.partial().passthrough(),
        })
        .passthrough(),
    ),
  })
  .passthrough();

export const ErrorSchema = z.object({ message: z.string() }).passthrough();

export type Product = z.infer<typeof ProductSchema>;
