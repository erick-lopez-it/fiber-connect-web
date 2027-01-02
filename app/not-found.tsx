import Link from "next/link";
import { isPanelOnlyMode } from "@/shared/config/panel-mode.config";

export default function NotFound() {
  const panelOnly = isPanelOnlyMode();

  return (
    <main
      id="main-content"
      className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center"
    >
      <h1 className="text-3xl font-bold">Página no encontrada</h1>
      <p>
        {panelOnly
          ? "Revisa la dirección o vuelve al panel."
          : "Revisa la dirección o vuelve al inicio."}
      </p>
      <Link
        href={panelOnly ? "/dashboard" : "/"}
        className="rounded-lg bg-(--primary) px-5 py-3 text-white"
      >
        {panelOnly ? "Volver al panel" : "Volver al inicio"}
      </Link>
    </main>
  );
}
