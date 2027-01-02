export const SESSION_HINT_COOKIE = "fc_session";
export const SESSION_HINT_VALUE = "1";
export const REQUIRES_LOGIN_EVENT = "fc:requires-login";

function writeHintCookie(value: string, maxAgeSeconds: number): void {
  if (typeof document === "undefined") return;
  const parts = [
    `${SESSION_HINT_COOKIE}=${value}`,
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
    "SameSite=Lax",
  ];
  if (window.location.protocol === "https:") {
    parts.push("Secure");
  }
  document.cookie = parts.join("; ");
}

export function setSessionHint(): void {
  writeHintCookie(SESSION_HINT_VALUE, 60 * 60 * 24 * 30);
}

export function clearSessionHint(): void {
  writeHintCookie("", 0);
}

export function hasSessionHint(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some(
      (entry) =>
        entry.trim() === `${SESSION_HINT_COOKIE}=${SESSION_HINT_VALUE}`,
    );
}

export function notifyRequiresLogin(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(REQUIRES_LOGIN_EVENT));
}
