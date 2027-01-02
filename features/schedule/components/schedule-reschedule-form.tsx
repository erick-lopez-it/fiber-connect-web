"use client";

import { useState } from "react";
import { FiCalendar, FiClock, FiRefreshCw } from "react-icons/fi";
import { useScheduleAvailability } from "../hooks/use-schedule-availability";
import type { RescheduleFormInput } from "../schedule.types";

interface ScheduleRescheduleFormProps {
  isRescheduling: boolean;
  onSubmit: (input: RescheduleFormInput) => Promise<void>;
}

export function ScheduleRescheduleForm({
  isRescheduling,
  onSubmit,
}: ScheduleRescheduleFormProps) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [tech, setTech] = useState("");
  const {
    availability,
    loading: loadingAvailability,
    error: availabilityError,
    refetch: refetchAvailability,
  } = useScheduleAvailability(date);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    void onSubmit({ date, time, tech });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-(--t-card-2) p-4 space-y-3"
    >
      <p className="text-[11px] font-bold uppercase tracking-wider text-(--t-faint)">
        Reprogramar visita
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="reschedule-date" className="t-field-label">
            Nueva fecha
          </label>
          <input
            id="reschedule-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="t-input w-full h-9 text-[13px]"
          />
        </div>
        <div>
          <label htmlFor="reschedule-time" className="t-field-label">
            <span>Franja horaria</span>
            <span className="t-field-optional">Opcional</span>
          </label>
          <input
            id="reschedule-time"
            type="text"
            placeholder="09:00 - 12:00"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="t-input w-full h-9 text-[13px]"
          />
        </div>
      </div>

      {date && (
        <div className="rounded-xl bg-(--t-card) border border-(--t-line) p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-(--t-muted)">
              <FiClock className="size-3.5" />
              Disponibilidad del día
            </span>
            {loadingAvailability ? (
              <span className="text-[11px] text-(--t-muted)">Consultando…</span>
            ) : availability ? (
              <span
                className={`t-pill ${
                  availability.occupiedCount === 0
                    ? "t-pill-good"
                    : availability.capacity !== null &&
                        availability.occupiedCount >= availability.capacity
                      ? "t-pill-bad"
                      : "t-pill-warn"
                }`}
              >
                {availability.occupiedCount === 0
                  ? "Día libre"
                  : `${availability.occupiedCount} ${
                      availability.occupiedCount === 1
                        ? "turno ocupado"
                        : "turnos ocupados"
                    }`}
                {availability.capacity !== null
                  ? ` / ${availability.capacity}`
                  : ""}
              </span>
            ) : null}
          </div>

          {availabilityError && (
            <div className="flex items-center justify-between gap-2 text-[11.5px] text-(--t-bad)">
              <span>{availabilityError}</span>
              <button
                type="button"
                onClick={refetchAvailability}
                className="t-link inline-flex items-center gap-1 shrink-0"
              >
                <FiRefreshCw className="size-3" />
                Reintentar
              </button>
            </div>
          )}

          {availability && availability.slots.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {availability.slots.map((slot) => (
                <button
                  key={slot.label}
                  type="button"
                  onClick={() => setTime(slot.label)}
                  className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium border transition-colors ${
                    time === slot.label
                      ? "border-(--t-primary) bg-(--t-primary-soft) text-(--t-primary-ink)"
                      : slot.available
                        ? "border-(--t-line) bg-(--t-card-2) text-(--t-text) hover:border-(--t-primary)"
                        : "border-(--t-warn)/40 bg-(--t-warn-soft) text-(--t-warn)"
                  }`}
                  title={
                    slot.available
                      ? "Franja disponible (clic para seleccionar)"
                      : "Franja con turnos asignados"
                  }
                >
                  {slot.label}
                  {!slot.available && " · Ocupado"}
                </button>
              ))}
            </div>
          )}

          {availability && availability.occupiedItems.length > 0 && (
            <ul className="space-y-1 pt-1 border-t border-(--t-line)">
              {availability.occupiedItems.slice(0, 5).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-[11.5px] text-(--t-muted)"
                >
                  <span className="truncate">
                    <strong className="text-(--t-text)">{item.time}</strong> ·{" "}
                    {item.label}
                  </span>
                  {item.technician && (
                    <span className="shrink-0 text-[11px] text-(--t-faint)">
                      {item.technician}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div>
        <label htmlFor="reschedule-tech" className="t-field-label">
          <span>Técnico asignado</span>
          <span className="t-field-optional">Opcional</span>
        </label>
        <input
          id="reschedule-tech"
          type="text"
          value={tech}
          onChange={(e) => setTech(e.target.value)}
          className="t-input w-full h-9 text-[13px]"
        />
      </div>
      <button
        type="submit"
        disabled={isRescheduling || !date}
        className="t-btn-sm t-btn-primary disabled:opacity-50"
      >
        <FiCalendar className="size-3.5" />
        {isRescheduling ? "Guardando…" : "Guardar reprogramación"}
      </button>
    </form>
  );
}
