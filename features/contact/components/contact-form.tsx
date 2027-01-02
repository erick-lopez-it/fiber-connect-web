"use client";

import { useEffect, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import {
  CONTACT_SUCCESS_DURATION,
  WHATSAPP_NUMBER,
} from "@/shared/config/app.config";
import { apiPost } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { extractValidationErrors } from "@/shared/utils/form-validation";
import { type contactFormInput, contactFormSchema } from "../contact.schemas";

const createWhatsAppUrl = (phoneNumber: string, message: string) =>
  `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

export function ContactForm({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const SubHeading = headingLevel === 1 ? "h2" : "h3";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [submitErrorMsg, setSubmitErrorMsg] = useState("");
  const [whatsappFallbackUrl, setWhatsappFallbackUrl] = useState<string | null>(
    null,
  );
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>(
    {},
  );
  const [formData, setFormData] = useState<contactFormInput>({
    firstName: "",
    lastName: "",
    email: "",
    subject: "",
    message: "",
  });

  useEffect(() => {
    if (submitStatus === "success") {
      const timer = setTimeout(() => {
        setSubmitStatus("idle");
      }, CONTACT_SUCCESS_DURATION);

      return () => clearTimeout(timer);
    }
  }, [submitStatus]);

  const validateField = (name: string, value: string) => {
    const partial = { ...formData, [name]: value };
    const result = contactFormSchema.safeParse(partial);

    if (!result.success) {
      const fieldError = result.error.issues.find((i) => i.path[0] === name);
      if (fieldError) {
        setValidationErrors((prev) => ({
          ...prev,
          [name]: fieldError.message,
        }));
      } else {
        setValidationErrors((prev) => {
          const next = { ...prev };
          delete next[name];
          return next;
        });
      }
    } else {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setTouchedFields((prev) => ({ ...prev, [name]: true }));
    validateField(name, value);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (touchedFields[name]) {
      validateField(name, value);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const allTouched = Object.fromEntries(
      Object.keys(formData).map((key) => [key, true]),
    );
    setTouchedFields(allTouched);

    const validation = contactFormSchema.safeParse(formData);

    if (!validation.success) {
      const errors = extractValidationErrors(validation.error);
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});
    setIsSubmitting(true);
    setSubmitStatus("idle");
    setSubmitErrorMsg("");
    setWhatsappFallbackUrl(null);

    try {
      await apiPost(
        API_CONFIG.ENDPOINTS.CONTACT,
        {
          name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
          email: formData.email.trim().toLowerCase(),
          subject: formData.subject.trim(),
          message: formData.message.trim(),
        },
        { credentials: "omit", skipAuthRefresh: true },
      );

      setSubmitStatus("success");
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        subject: "",
        message: "",
      });
      setTouchedFields({});
    } catch (err) {
      const phoneDigits = WHATSAPP_NUMBER.replace(/\D/g, "");
      if (phoneDigits) {
        const fullName = `${formData.firstName} ${formData.lastName}`.trim();
        const message = `Hola! Mi nombre es *${fullName}*\n\nEmail: ${formData.email}\nAsunto: ${formData.subject}\n\nConsulta:\n${formData.message}`;
        setWhatsappFallbackUrl(createWhatsAppUrl(phoneDigits, message));
      } else {
        setWhatsappFallbackUrl(null);
      }
      setSubmitErrorMsg(
        getErrorMessage(
          err,
          "No pudimos enviar el mensaje en este momento. Podés reintentar o enviarlo por WhatsApp.",
        ),
      );
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="contacto"
      className="contact-section-bg w-full relative pt-24 pb-16 sm:pt-28 lg:py-32 flex justify-center items-center overflow-hidden transition-colors duration-400"
    >
      <div className="max-w-300 w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="contact-card-bg w-full rounded-3xl overflow-clip bg-clip-padding flex flex-col lg:flex-row">
          <div className="contact-left-bg lg:w-2/5 flex flex-col justify-center items-start p-10 lg:p-14 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="contact-blob contact-blob--1 absolute -top-16 -left-16 size-75 rounded-full pointer-events-none bg-white/8 blur-[50px]"
            />
            <div
              aria-hidden="true"
              className="contact-blob contact-blob--2 absolute -bottom-16 -right-10 size-87.5 rounded-full pointer-events-none bg-white/6 blur-[60px]"
            />
            <div
              aria-hidden="true"
              className="contact-blob contact-blob--3 absolute top-1/2 left-1/2 size-50 rounded-full pointer-events-none bg-white/4 blur-2xl"
            />

            <div className="contact-slide contact-slide--right flex flex-col gap-3 relative z-10 w-full">
              <Heading className="font-syne text-[clamp(28px,2.8vw,42px)] font-extrabold tracking-tight leading-[1.05] text-white">
                ¿Cómo podemos
                <br />
                ayudarte?
              </Heading>
              <p className="text-[15px] lg:text-base font-light italic font-poppins leading-[1.6] mt-2 text-white">
                Dinos qué necesitás y nuestro equipo especializado lo resolverá.
              </p>
            </div>
          </div>

          <div className="contact-form-bg lg:w-3/5 flex flex-col justify-center p-10 lg:p-14">
            <SubHeading
              className="contact-title contact-slide contact-slide--left font-syne text-[clamp(26px,2.5vw,34px)] font-bold tracking-tight mb-8 lg:mb-10"
              style={{ animationDelay: "0.1s" }}
            >
              Contanos tu consulta
            </SubHeading>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="contact-slide contact-slide--left flex flex-col gap-5 lg:gap-6"
              style={{ animationDelay: "0.18s" }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="contact-firstName"
                    className="contact-label text-[11px] font-bold tracking-[0.15em] uppercase"
                  >
                    Nombres
                  </label>
                  <input
                    id="contact-firstName"
                    type="text"
                    name="firstName"
                    autoComplete="given-name"
                    value={formData.firstName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(validationErrors.firstName)}
                    className="contact-input rounded-xl px-5 py-4 text-[15px] w-full transition-colors duration-300"
                  />
                  {validationErrors.firstName && (
                    <span className="contact-error-text text-[11px] font-medium mt-1">
                      {validationErrors.firstName}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="contact-lastName"
                    className="contact-label text-[11px] font-bold tracking-[0.15em] uppercase"
                  >
                    Apellidos
                  </label>
                  <input
                    id="contact-lastName"
                    type="text"
                    name="lastName"
                    autoComplete="family-name"
                    value={formData.lastName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(validationErrors.lastName)}
                    className="contact-input rounded-xl px-5 py-4 text-[15px] w-full transition-colors duration-300"
                  />
                  {validationErrors.lastName && (
                    <span className="contact-error-text text-[11px] font-medium mt-1">
                      {validationErrors.lastName}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-email"
                  className="contact-label text-[11px] font-bold tracking-[0.15em] uppercase"
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={Boolean(validationErrors.email)}
                  className="contact-input rounded-xl px-5 py-4 text-[15px] w-full transition-colors duration-300"
                />
                {validationErrors.email && (
                  <span className="contact-error-text text-[11px] font-medium mt-1">
                    {validationErrors.email}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-subject"
                  className="contact-label text-[11px] font-bold tracking-[0.15em] uppercase"
                >
                  Asunto
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={Boolean(validationErrors.subject)}
                  className="contact-input rounded-xl px-5 py-4 text-[15px] w-full transition-colors duration-300"
                />
                {validationErrors.subject && (
                  <span className="contact-error-text text-[11px] font-medium mt-1">
                    {validationErrors.subject}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-message"
                  className="contact-label text-[11px] font-bold tracking-[0.15em] uppercase"
                >
                  Mensaje
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={Boolean(validationErrors.message)}
                  className="contact-input rounded-xl px-5 py-4 text-[15px] w-full transition-colors duration-300 resize-none h-35"
                />
                {validationErrors.message && (
                  <span className="contact-error-text text-[11px] font-medium mt-1">
                    {validationErrors.message}
                  </span>
                )}
              </div>

              {submitStatus === "success" && (
                <div className="contact-success-msg p-4 mt-2 rounded-xl text-sm font-medium">
                  ¡Mensaje enviado exitosamente! Te contactaremos pronto.
                </div>
              )}
              {submitStatus === "error" && (
                <div
                  role="alert"
                  className="contact-error-msg p-4 mt-2 rounded-xl text-sm font-medium space-y-2"
                >
                  <p>{submitErrorMsg}</p>
                  {whatsappFallbackUrl && (
                    <a
                      href={whatsappFallbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 underline font-semibold"
                    >
                      Enviar esta consulta por WhatsApp
                    </a>
                  )}
                </div>
              )}

              <div className="flex justify-end mt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`brk-btn inline-flex items-center justify-center shrink-0 ${isSubmitting ? "opacity-70 pointer-events-none" : ""}`}
                >
                  {isSubmitting ? "Enviando..." : "Enviar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
