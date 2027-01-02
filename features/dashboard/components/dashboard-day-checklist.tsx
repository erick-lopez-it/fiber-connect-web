"use client";

import Link from "next/link";
import { useState } from "react";
import { FiArrowRight, FiCheck, FiCheckCircle, FiPlus } from "react-icons/fi";
import type { DayChecklistItem } from "../dashboard.types";

interface DashboardDayChecklistProps {
  items: DayChecklistItem[];
}

export function DashboardDayChecklist({ items }: DashboardDayChecklistProps) {
  const [doneTaskIds, setDoneTaskIds] = useState<Record<string, boolean>>({});

  const completedTasksCount = items.filter((t) => doneTaskIds[t.id]).length;
  const remainingCount = Math.max(0, items.length - completedTasksCount);

  return (
    <div
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-3 flex-1 min-w-0"
    >
      <div className="flex-1 flex flex-col min-w-0">
        <div className="t-chead justify-between gap-2 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiCheckCircle className="size-4" />
            </span>
            <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
              Pendientes de hoy
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`t-badge ${remainingCount > 0 ? "t-badge-accent-2" : ""}`}
            >
              {remainingCount}
            </span>
            <Link
              href="/dashboard/orders"
              aria-label="Ver órdenes"
              className="size-8 rounded-full bg-(--t-card-2) flex items-center justify-center text-(--t-text) shrink-0 transition-colors hover:bg-(--t-hover)"
            >
              <FiPlus className="size-4" />
            </Link>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-2">
            <p className="text-[15px] min-[1800px]:text-[16px] font-semibold text-(--t-text)">
              Sin tareas pendientes
            </p>
            <p className="mt-1 text-[13px] min-[1800px]:text-[14px] text-(--t-muted) max-w-[28ch]">
              Las órdenes y alertas del día aparecerán aquí.
            </p>
          </div>
        ) : (
          <div className="flex-1">
            {items.slice(0, 4).map((task) => {
              const checked = Boolean(doneTaskIds[task.id]);
              return (
                <div key={task.id} data-row className="t-drow min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      setDoneTaskIds((prev) => ({
                        ...prev,
                        [task.id]: !prev[task.id],
                      }))
                    }
                    aria-label={`Marcar ${task.title}`}
                    aria-pressed={checked}
                    className={`rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer size-6 ${
                      checked
                        ? "bg-(--t-primary) text-(--t-on-primary)"
                        : "border border-(--t-line-2) bg-(--t-card) hover:bg-(--t-card-2)"
                    }`}
                  >
                    {checked && <FiCheck className="size-3.5" />}
                  </button>
                  <Link href={task.href} className="min-w-0 flex-1 group">
                    <p
                      className={`text-[14px] font-semibold leading-snug truncate ${
                        checked
                          ? "line-through text-(--t-faint)"
                          : "text-(--t-text) group-hover:underline"
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-[12.5px] text-(--t-muted) truncate">
                      {task.meta}
                    </p>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="pt-2.5 border-t border-(--t-line) flex items-center justify-between gap-2">
        <span className="text-[13px] text-(--t-muted) truncate">
          {items.length > 0
            ? `${completedTasksCount} de ${items.length} completadas`
            : "Agenda operativa al día"}
        </span>
        <Link
          href="/dashboard/orders?view=bench"
          className="t-link inline-flex items-center gap-1 shrink-0"
        >
          Ir al tablero <FiArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
