import { useId } from "react";

const PROBLEM_ITEMS = [
  {
    id: "night-vision",
    title: "La cámara casi no ve de noche",
    description: "Las horas de más riesgo son las que peor se graban.",
    icon: (
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    ),
  },
  {
    id: "missing-footage",
    title: "El video que buscas no está",
    description:
      "A veces la memoria se llena y la cámara deja de grabar sin avisar.",
    icon: (
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <ellipse cx="12" cy="6" rx="8" ry="3" />
        <path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
      </svg>
    ),
  },
  {
    id: "camera-shutdown",
    title: "La cámara se apaga sola",
    description: "Un reinicio inesperado la deja sin grabar durante horas.",
    icon: (
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M3 8h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <path d="M16 11l5-3v8l-5-3" />
        <path d="M3 3l18 18" />
      </svg>
    ),
  },
  {
    id: "slow-internet",
    title: "El internet va lento",
    description:
      "Lo notas más cuando varios dispositivos se conectan a la vez.",
    icon: (
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M4.5 18a9 9 0 1 1 15 0" />
        <path d="M12 14l4-5" />
        <circle cx="12" cy="14" r="1" />
      </svg>
    ),
  },
  {
    id: "wifi-coverage",
    title: "El Wi\u2011Fi no llega a todos lados",
    description: "Las paredes y la distancia al router debilitan la señal.",
    icon: (
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0" />
        <circle cx="12" cy="19.5" r="1" />
      </svg>
    ),
  },
];

export default function Problems() {
  const titleId = useId();

  return (
    <section className="problems-section" aria-labelledby={titleId}>
      <div className="problems-inner">
        <div className="problems-intro">
          <span className="problems-bar" aria-hidden="true" />
          <h2 id={titleId} className="problems-title">
            ¿Tus cámaras o tu internet te dan problemas?
          </h2>
          <p className="problems-lead">Mira si te suena alguno de estos.</p>
        </div>

        <ul className="problems-list">
          {PROBLEM_ITEMS.map((item) => (
            <li key={item.id} className="problems-card">
              <div className="problems-card-icon">{item.icon}</div>
              <div>
                <h3 className="problems-card-title">{item.title}</h3>
                <p className="problems-card-desc">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
