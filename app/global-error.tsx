"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="es">
      <body className="min-h-screen flex items-center justify-center px-6 py-16 bg-slate-950 text-slate-100 font-sans">
        <main
          role="alert"
          className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900 p-7 text-center space-y-4"
        >
          <h1 className="text-2xl font-bold">Ocurrió un error inesperado</h1>
          <p className="text-sm text-slate-300">
            No pudimos completar la carga de la aplicación. Intentá nuevamente.
          </p>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
