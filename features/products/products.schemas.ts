import { z } from "zod";

const timestamp = z
  .string()
  .refine((value) => Number.isFinite(Date.parse(value)), "Fecha inválida");
const money = z.union([
  z
    .string()
    .regex(/^\d+(?:\.\d{1,2})?$/)
    .refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0),
  z.number().nonnegative(),
]);
export const productResponseSchema = z.object({
  id: z.string().min(1).max(191),
  sku: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  name: z.string().min(1),
  description: z
    .string()
    .nullable()
    .transform((value) => value ?? ""),
  price: money,
  stock: z.number().int().nonnegative(),
  isActive: z.boolean(),
  imageUrl: z.string().nullable().optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
});
