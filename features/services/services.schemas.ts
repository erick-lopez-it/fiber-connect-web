import { z } from "zod";

const timestamp = z
  .string()
  .refine((value) => Number.isFinite(Date.parse(value)), "Fecha inválida");

export const serviceResponseSchema = z.object({
  id: z.string().min(1).max(191),
  name: z.string().min(1),
  description: z.string().nullable(),
  category: z.string().nullable().optional(),
  basePrice: z.union([z.number(), z.string()]).nullable().optional(),
  durationMinutes: z.number().int().nonnegative().nullable().optional(),
  isActive: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
});
