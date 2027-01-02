export const formatAuditDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const parseChanges = (
  changes: Record<string, unknown> | string | null | undefined,
): Record<string, unknown> | null => {
  if (!changes) return null;
  if (typeof changes === "object" && !Array.isArray(changes)) {
    return changes;
  }
  if (typeof changes === "string") {
    try {
      const parsed: unknown = JSON.parse(changes);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
};
