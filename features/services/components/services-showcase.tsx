import { useId } from "react";

export function ServicesShowcase() {
  const titleId = useId();

  return (
    <section
      id="servicios"
      className="services-bento-section scroll-mt-20"
      aria-labelledby={titleId}
    >
      <div className="services-bento-inner">
        <div className="services-bento-head">
          <div className="services-bento-title">
            <span className="services-bento-bar" aria-hidden="true" />
            <h2 id={titleId}>Nosotros lo resolvemos por ti</h2>
          </div>
          <p className="services-bento-lead">
            Instalamos tus cámaras y llevamos internet a tu casa con Starlink.
          </p>
        </div>

        <div className="services-bento-grid">
          <article className="services-bento-tile services-bento-tile--1">
            <svg
              className="services-bento-art"
              viewBox="0 0 320 320"
              aria-hidden="true"
              focusable="false"
            >
              <g
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.16"
                strokeWidth="2"
              >
                <circle cx="160" cy="160" r="150" />
                <circle cx="160" cy="160" r="112" />
                <circle cx="160" cy="160" r="74" />
              </g>
              <circle
                cx="160"
                cy="160"
                r="34"
                fill="#FFFFFF"
                fillOpacity="0.1"
              />
              <circle cx="215" cy="105" r="9" fill="#2BE4C0" />
            </svg>
            <h3>Instalación de cámaras</h3>
            <p>
              Elegimos el modelo y el lugar exacto para que no queden puntos
              ciegos.
            </p>
          </article>

          <article className="services-bento-tile services-bento-tile--2">
            <svg
              className="services-bento-art"
              viewBox="0 0 120 120"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="60" cy="60" r="42" fill="#BFE0FF" />
              <circle cx="80" cy="48" r="38" fill="#06122E" />
              <g fill="#BFE0FF">
                <circle cx="100" cy="90" r="2.5" />
                <circle cx="22" cy="22" r="2" />
                <circle cx="104" cy="20" r="1.8" />
              </g>
            </svg>
            <h3>Visión nocturna</h3>
            <p>Equipos pensados para dar imagen clara cuando hay poca luz.</p>
          </article>

          <article className="services-bento-tile services-bento-tile--3">
            <svg
              className="services-bento-art"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4.5 12 3.5 3.5 0 0 0 6 19z"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.55"
                strokeWidth="0.9"
              />
            </svg>
            <h3>Respaldo de videos</h3>
            <p>Tus grabaciones se guardan solas y las ves cuando quieras.</p>
          </article>

          <article className="services-bento-tile services-bento-tile--4">
            <svg
              className="services-bento-art"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M4.5 18a9 9 0 1 1 15 0"
                fill="none"
                stroke="#0B1F4D"
                strokeOpacity="0.28"
                strokeWidth="1.1"
              />
              <path
                d="M12 14l4-5"
                stroke="#0B1F4D"
                strokeOpacity="0.28"
                strokeWidth="1.1"
              />
              <circle
                cx="12"
                cy="14"
                r="1.2"
                fill="#0B1F4D"
                fillOpacity="0.28"
              />
            </svg>
            <h3>Internet con Starlink</h3>
            <p>
              Instalamos y configuramos el equipo para que tu casa tenga
              conexión.
            </p>
          </article>

          <article className="services-bento-tile services-bento-tile--5">
            <svg
              className="services-bento-art"
              viewBox="0 0 220 220"
              aria-hidden="true"
              focusable="false"
            >
              <polygon points="140,0 175,0 75,220 40,220" fill="#BFD6FF" />
              <polygon points="185,0 205,0 105,220 85,220" fill="#9DBEFF" />
            </svg>
            <h3>Mantenimiento preventivo</h3>
            <p>
              Revisamos tus equipos cada cierto tiempo para evitar fallas antes
              de que ocurran.
            </p>
          </article>

          <article className="services-bento-tile services-bento-tile--6">
            <svg
              className="services-bento-art"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.3"
                strokeWidth="1"
              />
              <circle
                cx="12"
                cy="19.5"
                r="1"
                fill="#FFFFFF"
                fillOpacity="0.3"
              />
            </svg>
            <h3>Wi&#8209;Fi en toda la casa</h3>
            <p>Llevamos la señal hasta el patio y los cuartos más alejados.</p>
          </article>

          <article className="services-bento-tile services-bento-tile--7">
            <svg
              className="services-bento-art"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <rect
                x="6"
                y="2"
                width="12"
                height="22"
                rx="2.5"
                fill="none"
                stroke="#4DB8FF"
                strokeOpacity="0.45"
                strokeWidth="0.7"
              />
              <path
                d="M10.5 21h3"
                stroke="#4DB8FF"
                strokeOpacity="0.45"
                strokeWidth="0.7"
              />
            </svg>
            <h3>Monitoreo desde el celular</h3>
            <p>
              Ves tus cámaras en vivo desde cualquier lugar con una aplicación
              sencilla.
            </p>
          </article>

          <article className="services-bento-tile services-bento-tile--8">
            <svg
              className="services-bento-art"
              viewBox="0 0 140 140"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="80" cy="60" r="52" fill="#BFD6FF" />
              <circle cx="62" cy="86" r="34" fill="#1F6BFF" fillOpacity="0.3" />
            </svg>
            <h3>Soporte técnico</h3>
            <p>
              Te atendemos cuando algo falla y lo resolvemos de forma rápida.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
