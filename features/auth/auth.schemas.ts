import type { ZodType } from "zod";
import type {
  AuthUser,
  DashboardAccent,
  DashboardDensity,
  UserRole,
} from "./auth.types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const VALID_ROLES = new Set<UserRole>(["ADMIN", "SUPER_ADMIN"]);
const VALID_ACCENTS = new Set<DashboardAccent>([
  "steel",
  "sage",
  "sand",
  "lavender",
  "terracotta",
]);
const VALID_DENSITIES = new Set<DashboardDensity>(["comfortable", "compact"]);

type SafeParseResult<T> =
  { success: true; data: T } | { success: false; error: Error };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidEmail(value: unknown): value is string {
  return typeof value === "string" && EMAIL_RE.test(value);
}

function isOptionalNullableString(
  value: unknown,
): value is string | null | undefined {
  return value === undefined || value === null || typeof value === "string";
}

function createValidatorSchema<T>(
  parseValue: (input: unknown) => T | null,
): ZodType<T> {
  const safeParse = (input: unknown): SafeParseResult<T> => {
    const parsed = parseValue(input);
    if (parsed === null) {
      return {
        success: false,
        error: new Error("Invalid auth response payload"),
      };
    }
    return { success: true, data: parsed };
  };

  const parse = (input: unknown): T => {
    const parsed = parseValue(input);
    if (parsed === null) {
      throw new Error("Invalid auth response payload");
    }
    return parsed;
  };

  return { safeParse, parse } as unknown as ZodType<T>;
}

function parseUserResponse(input: unknown): AuthUser | null {
  if (!isRecord(input)) return null;

  const {
    id,
    email,
    name,
    role,
    image,
    jobTitle,
    phone,
    dashboardAccent,
    dashboardDensity,
    reducedMotion,
    createdAt,
    updatedAt,
  } = input;

  if (typeof id !== "string" || id.length === 0) return null;
  if (!isValidEmail(email)) return null;
  if (name !== null && typeof name !== "string") return null;
  if (typeof role !== "string" || !VALID_ROLES.has(role as UserRole)) {
    return null;
  }
  if (!isOptionalNullableString(image)) return null;
  if (!isOptionalNullableString(jobTitle)) return null;
  if (!isOptionalNullableString(phone)) return null;
  if (
    dashboardAccent !== undefined &&
    (typeof dashboardAccent !== "string" ||
      !VALID_ACCENTS.has(dashboardAccent as DashboardAccent))
  ) {
    return null;
  }
  if (
    dashboardDensity !== undefined &&
    (typeof dashboardDensity !== "string" ||
      !VALID_DENSITIES.has(dashboardDensity as DashboardDensity))
  ) {
    return null;
  }
  if (reducedMotion !== undefined && typeof reducedMotion !== "boolean") {
    return null;
  }
  if (createdAt !== undefined && typeof createdAt !== "string") return null;
  if (updatedAt !== undefined && typeof updatedAt !== "string") return null;

  const user: AuthUser = {
    id,
    email,
    name,
    role: role as UserRole,
  };
  if (image !== undefined) user.image = image;
  if (jobTitle !== undefined) user.jobTitle = jobTitle;
  if (phone !== undefined) user.phone = phone;
  if (dashboardAccent !== undefined) {
    user.dashboardAccent = dashboardAccent as DashboardAccent;
  }
  if (dashboardDensity !== undefined) {
    user.dashboardDensity = dashboardDensity as DashboardDensity;
  }
  if (reducedMotion !== undefined) user.reducedMotion = reducedMotion;
  if (createdAt !== undefined) user.createdAt = createdAt;
  if (updatedAt !== undefined) user.updatedAt = updatedAt;

  return user;
}

interface SessionResponsePayload {
  user: AuthUser;
}

function parseSessionResponse(input: unknown): SessionResponsePayload | null {
  if (!isRecord(input)) return null;
  const user = parseUserResponse(input.user);
  if (!user) return null;
  return { user };
}

type MeResponsePayload = AuthUser | SessionResponsePayload;

function parseMeResponse(input: unknown): MeResponsePayload | null {
  return parseUserResponse(input) ?? parseSessionResponse(input);
}

type LoginResponsePayload =
  | { requiresOtp: true; email: string }
  | { requiresOTP: true; challenge?: string; email?: string }
  | SessionResponsePayload;

function parseLoginResponse(input: unknown): LoginResponsePayload | null {
  if (!isRecord(input)) return null;

  if (input.requiresOtp === true && isValidEmail(input.email)) {
    return { requiresOtp: true, email: input.email };
  }

  if (input.requiresOTP === true) {
    const { challenge, email } = input;
    if (
      challenge !== undefined &&
      (typeof challenge !== "string" || challenge.length === 0)
    ) {
      return null;
    }
    if (email !== undefined && !isValidEmail(email)) {
      return null;
    }
    const result: { requiresOTP: true; challenge?: string; email?: string } = {
      requiresOTP: true,
    };
    if (challenge !== undefined) result.challenge = challenge;
    if (email !== undefined) result.email = email;
    return result;
  }

  return parseSessionResponse(input);
}

interface ResendOtpResponsePayload {
  sent?: boolean;
  challenge?: string;
}

function parseResendOtpResponse(
  input: unknown,
): ResendOtpResponsePayload | null {
  if (!isRecord(input)) return null;
  const { sent, challenge } = input;
  if (sent !== undefined && typeof sent !== "boolean") return null;
  if (challenge !== undefined && typeof challenge !== "string") return null;
  const result: ResendOtpResponsePayload = {};
  if (sent !== undefined) result.sent = sent;
  if (challenge !== undefined) result.challenge = challenge;
  return result;
}

export const userResponseSchema = createValidatorSchema(parseUserResponse);

export const sessionResponseSchema =
  createValidatorSchema(parseSessionResponse);

export const meResponseSchema = createValidatorSchema(parseMeResponse);

export const loginResponseSchema = createValidatorSchema(parseLoginResponse);

export const resendOtpResponseSchema = createValidatorSchema(
  parseResendOtpResponse,
);
