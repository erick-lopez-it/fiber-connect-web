import { z } from "zod";

const baseCustomerSchema = {
  customerFirstName: z
    .string({ error: "Este campo es obligatorio" })
    .min(1, { error: "Este campo es obligatorio" })
    .max(50, { error: "Máximo 50 caracteres" })
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/, { error: "Solo letras permitidas" }),

  customerLastName: z
    .string({ error: "Este campo es obligatorio" })
    .min(1, { error: "Este campo es obligatorio" })
    .max(50, { error: "Máximo 50 caracteres" })
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/, { error: "Solo letras permitidas" }),

  customerPhone: z
    .string({ error: "Este campo es obligatorio" })
    .min(1, { error: "Este campo es obligatorio" })
    .min(8, { error: "Mínimo 8 dígitos" })
    .max(15, { error: "Máximo 15 dígitos" })
    .regex(/^[\d\s\-+()]+$/, { error: "Formato de número inválido" }),

  customerEmail: z.union([
    z.literal(""),
    z.email({ error: "Correo electrónico inválido" }),
  ]),

  customerAddress: z
    .string({ error: "Este campo es obligatorio" })
    .min(1, { error: "Este campo es obligatorio" })
    .min(5, { error: "Mínimo 5 caracteres" })
    .max(200, { error: "Máximo 200 caracteres" }),
};

const metodoPago = z.enum(
  ["TRANSFERENCIA", "TARJETA_CREDITO", "TARJETA_DEBITO", "EFECTIVO"],
  { error: "Selecciona un método de pago válido" },
);

export const productOrderFormSchema = z.object({
  ...baseCustomerSchema,
  paymentMethod: metodoPago,
});

export type ProductOrderFormInput = z.infer<typeof productOrderFormSchema>;

export const orderTrackResponseSchema = z.object({
  orderNumber: z.string().min(1),
  type: z.enum(["PRODUCT", "SERVICE"]),
  status: z.string().min(1),
  isPaid: z.boolean(),
  total: z.number().nullable().optional(),
  paymentMethod: z.string().nullable().optional(),
  serviceName: z.string().nullable().optional(),
  preferredDate: z.string().nullable().optional(),
  preferredTime: z.string().nullable().optional(),
  items: z
    .array(
      z.object({
        productName: z.string().min(1),
        quantity: z.number().int().positive(),
        price: z.number().optional(),
        subtotal: z.number(),
      }),
    )
    .optional()
    .default([]),
  createdAt: z.string().min(1),
});

export type TrackedOrder = z.infer<typeof orderTrackResponseSchema>;
