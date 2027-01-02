import { z } from "zod";

export const contactFormSchema = z.object({
  firstName: z
    .string({ error: "Este campo es obligatorio" })
    .min(1, { error: "Este campo es obligatorio" })
    .max(50, { error: "Máximo 50 caracteres" }),

  lastName: z
    .string({ error: "Este campo es obligatorio" })
    .min(1, { error: "Este campo es obligatorio" })
    .max(50, { error: "Máximo 50 caracteres" }),

  email: z.email({ error: "Email inválido" }),

  subject: z
    .string({ error: "Este campo es obligatorio" })
    .trim()
    .min(2, { error: "El asunto debe tener al menos 2 caracteres" })
    .max(100, { error: "Máximo 100 caracteres" }),

  message: z
    .string({ error: "Este campo es obligatorio" })
    .trim()
    .min(5, { error: "El mensaje debe tener al menos 5 caracteres" })
    .max(1000, { error: "Máximo 1000 caracteres" }),
});

export type contactFormInput = z.infer<typeof contactFormSchema>;
