"use client";

import { useId, useState } from "react";
import { FiMinus, FiPlus } from "react-icons/fi";

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
}

export default function FaqAccordion({ items }: { items: readonly FaqItem[] }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const baseId = useId();

  const toggle = (id: number) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <ul className="divide-y divide-(--border-color)">
      {items.map((faq) => {
        const isOpen = openId === faq.id;
        const panelId = `${baseId}-panel-${faq.id}`;

        return (
          <li key={faq.id}>
            <button
              type="button"
              onClick={() => toggle(faq.id)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="w-full flex items-center justify-between gap-6 py-6 text-left group cursor-pointer"
            >
              <span
                className={`text-[15px] md:text-[16px] font-medium leading-snug transition-colors duration-200 ${
                  isOpen
                    ? "text-(--text)"
                    : "text-(--text-secondary) group-hover:text-(--text)"
                }`}
              >
                {faq.question}
              </span>

              <span
                className={`shrink-0 transition-colors duration-200 ${
                  isOpen ? "text-(--text)" : "text-(--text-secondary)"
                }`}
                aria-hidden="true"
              >
                {isOpen ? (
                  <FiMinus className="size-5" />
                ) : (
                  <FiPlus className="size-5" />
                )}
              </span>
            </button>

            <div
              id={panelId}
              inert={!isOpen || undefined}
              className={`grid transition-[grid-template-rows,opacity] duration-350 ease-in-out ${
                isOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="pb-6 text-sm/relaxed md:text-[15px] text-(--text-secondary) font-light max-w-170">
                  {faq.answer}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
