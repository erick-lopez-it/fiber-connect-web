"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isPanelOnlyMode } from "@/shared/config/panel-mode.config";

export default function RouteError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const pathname = usePathname();
  const panelOnly = isPanelOnlyMode();
  const backHref = panelOnly
    ? pathname === "/login"
      ? "/login"
      : "/dashboard"
    : "/";
  const backLabel = panelOnly
    ? pathname === "/login"
      ? "Volver al inicio de sesión"
      : "Volver al panel"
    : "Volver al inicio";

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section
      role="alert"
      className="min-h-[50vh] flex flex-col items-center justify-center gap-4 px-6 py-24 text-center"
    >
      <h1 className="text-2xl font-bold">No pudimos cargar esta página</h1>
      <p>Vuelve a intentarlo en unos momentos.</p>
      <button
        type="button"
        onClick={retry}
        className="rounded-lg bg-(--primary) px-5 py-3 text-white"
      >
        Reintentar
      </button>
      <Link href={backHref}>{backLabel}</Link>
    </section>
  );
}
