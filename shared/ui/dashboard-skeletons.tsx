"use client";

export function DashboardPageSkeleton() {
  return (
    <div
      role="status"
      className="space-y-3 md:space-y-3.5"
      aria-busy="true"
      aria-label="Cargando sección..."
    >
      <div className="fc-phead">
        <div className="fc-phead-text space-y-2">
          <div className="fc-skeleton h-8 sm:h-9 w-52 max-w-full rounded-xl" />
          <div className="fc-skeleton h-4 w-72 max-w-full rounded-lg" />
        </div>
        <div className="fc-phead-actions">
          <div className="fc-skeleton h-10 w-32 rounded-full" />
          <div className="fc-skeleton h-10 w-36 rounded-full" />
        </div>
      </div>

      <div className="fc-kpi-grid grid grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="t-card rounded-[22px] p-4 space-y-3">
            <div className="fc-skeleton h-3.5 w-24 max-w-full" />
            <div className="fc-skeleton h-7 w-28 max-w-full" />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="fc-skeleton h-10 w-full sm:w-64 rounded-full" />
        <div className="flex flex-wrap gap-2">
          <div className="fc-skeleton h-8.5 w-20 rounded-full" />
          <div className="fc-skeleton h-8.5 w-24 rounded-full" />
          <div className="fc-skeleton h-8.5 w-24 rounded-full" />
        </div>
      </div>

      <div className="t-card rounded-[22px] p-4 md:p-5 space-y-3">
        {[0, 1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between gap-3 sm:gap-4 py-2"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="fc-skeleton size-9.5 rounded-full shrink-0" />
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="fc-skeleton h-4 w-44 max-w-full" />
                <div className="fc-skeleton h-3 w-28 max-w-full" />
              </div>
            </div>
            <div className="fc-skeleton h-6 w-20 rounded-full shrink-0" />
            <div className="fc-skeleton h-5 w-24 shrink-0 hidden sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSectionSkeleton() {
  return (
    <div
      role="status"
      className="t-card rounded-[22px] p-4 md:p-5 space-y-4"
      aria-busy="true"
      aria-label="Cargando módulo..."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2 min-w-0">
          <div className="fc-skeleton h-5 w-44 max-w-full" />
          <div className="fc-skeleton h-3.5 w-64 max-w-full" />
        </div>
        <div className="fc-skeleton h-8 w-28 rounded-full shrink-0" />
      </div>
      <div className="fc-skeleton h-64 w-full rounded-[18px]" />
    </div>
  );
}

export function ScheduleSkeleton() {
  return (
    <div
      role="status"
      className="space-y-3 md:space-y-3.5"
      aria-busy="true"
      aria-label="Cargando agenda técnica..."
    >
      <div className="fc-phead">
        <div className="fc-phead-text space-y-2">
          <div className="fc-skeleton h-8 sm:h-9 w-52 max-w-full rounded-xl" />
          <div className="fc-skeleton h-4 w-72 max-w-full rounded-lg" />
        </div>
        <div className="fc-phead-actions">
          <div className="fc-skeleton h-10 w-44 rounded-full shrink-0" />
        </div>
      </div>

      <div className="fc-kpi-grid grid grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="t-card rounded-[22px] p-4 space-y-3">
            <div className="fc-skeleton h-3.5 w-24 max-w-full" />
            <div className="fc-skeleton h-7 w-16 max-w-full" />
          </div>
        ))}
      </div>

      <div className="fc-cal-grid">
        {[0, 1, 2, 3, 4, 5, 6].map((day) => (
          <div key={day} className="fc-cal-day">
            <div className="fc-skeleton h-5 w-20" />
            <div className="fc-skeleton h-16 w-full rounded-xl" />
            <div className="fc-skeleton h-16 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
