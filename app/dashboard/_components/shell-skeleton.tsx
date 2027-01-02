"use client";

import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";

export default function DashboardShellSkeleton() {
  return (
    <div className="fc-app" aria-busy="true" aria-live="polite">
      <aside aria-hidden="true" className="t-side gap-3">
        <div className="flex items-center gap-2.5 px-1 pb-1 min-w-0 max-[999px]:justify-center">
          <div className="size-9 rounded-xl bg-white/10 animate-pulse shrink-0" />
          <div className="space-y-1.5 flex-1 min-w-0 max-[999px]:hidden">
            <div className="h-4 w-28 rounded bg-white/10 animate-pulse" />
            <div className="h-3 w-24 rounded bg-white/10 animate-pulse" />
          </div>
        </div>

        <div className="flex-1 space-y-2 py-2">
          {[0, 1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="h-10.5 w-full rounded-full bg-white/8 animate-pulse"
            />
          ))}
        </div>
      </aside>

      <div className="fc-stage">
        <span className="sr-only" role="status">
          Comprobando sesión
        </span>

        <div aria-hidden="true" className="fc-top">
          <div className="fc-top-mark">
            <div className="size-7.5 rounded-lg bg-white/12 animate-pulse" />
          </div>

          <span className="fc-top-name">
            <span className="block h-4.5 w-24 rounded bg-white/12 animate-pulse" />
          </span>

          <div className="fc-top-me-wrap">
            <div className="fc-top-me pointer-events-none">
              <span className="fc-top-me-av animate-pulse" />
              <span className="fc-top-me-name">
                <span className="block fc-skeleton h-3.5 w-24 rounded-full" />
              </span>
            </div>
          </div>

          <div className="fc-top-tools">
            <div className="fc-tsearch pointer-events-none">
              <span className="fc-skeleton h-3.5 w-24 rounded-full" />
            </div>
            <div className="fc-tbtn fc-tbtn-mobile-only pointer-events-none">
              <span className="size-4.5 rounded-full bg-white/12 animate-pulse" />
            </div>
            <div className="fc-tbtn pointer-events-none">
              <span className="size-4.5 rounded-full bg-(--t-card-2) max-[760px]:bg-white/12 animate-pulse" />
            </div>
            <div className="fc-tbtn fc-tbtn-theme pointer-events-none">
              <span className="size-4.5 rounded-full bg-(--t-card-2) max-[760px]:bg-white/12 animate-pulse" />
            </div>
            <div className="fc-tbtn pointer-events-none">
              <span className="size-4.5 rounded-full bg-(--t-card-2) max-[760px]:bg-white/12 animate-pulse" />
            </div>
          </div>
        </div>

        <div className="fc-scroll">
          <main
            id="main-content"
            tabIndex={-1}
            className="fc-main-content outline-none"
          >
            <DashboardPageSkeleton />
          </main>
        </div>
      </div>
    </div>
  );
}
