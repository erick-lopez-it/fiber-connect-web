import { useId } from "react";

export default function HeroBackground() {
  const idPrefix = useId();
  const bgId = `${idPrefix}-bg`;
  const bandId = `${idPrefix}-band`;
  const wedgeId = `${idPrefix}-wedge`;

  return (
    <div className="hero-ribbon-background" aria-hidden="true">
      <svg
        viewBox="0 0 1440 800"
        preserveAspectRatio="xMaxYMax slice"
        aria-hidden="true"
        focusable="false"
        className="hero-ribbon-art"
      >
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#040B1F" />
            <stop offset="0.6" stopColor="#091E52" />
            <stop offset="1" stopColor="#113A8A" />
          </linearGradient>
          <linearGradient
            id={bandId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="100"
            x2="0"
            y2="800"
          >
            <stop offset="0" stopColor="#071E63" />
            <stop offset="0.5" stopColor="#0E3B9E" />
            <stop offset="1" stopColor="#1D68D6" />
          </linearGradient>
          <linearGradient
            id={wedgeId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="330"
            x2="0"
            y2="800"
          >
            <stop offset="0" stopColor="#061A54" />
            <stop offset="1" stopColor="#1652B8" />
          </linearGradient>
        </defs>
        <rect width="1440" height="800" fill={`url(#${bgId})`} />
        <polygon points="0,420 0,800 650,800" fill="#2F6FE0" opacity="0.18" />
        <polygon
          points="1180,0 1440,0 1440,230"
          fill="#8EC5FF"
          opacity="0.08"
        />
        <polygon
          points="1130,0 1440,0 1440,800 880,800"
          fill="#8EC5FF"
          opacity="0.04"
        />
        <polygon
          points="1440,330 1250,700 1340,800 1440,800"
          fill="#030A20"
          opacity="0.92"
        />
        <polygon
          points="1440,410 1310,690 1380,800 1440,800"
          fill={`url(#${wedgeId})`}
          opacity="0.92"
        />
        <polygon
          points="985,0 1285,0 1035,800 735,800"
          fill={`url(#${bandId})`}
          opacity="0.96"
        />
        <polygon
          points="905,0 985,0 735,800 655,800"
          fill="#3A7DFF"
          opacity="0.34"
        />
        <polygon
          points="860,0 892,0 640,800 612,800"
          fill="#6CA6FF"
          opacity="0.22"
        />
        <path
          d="M1085 60L960 330M1330 150L1250 300"
          stroke="#7FB2FF"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.45"
        />
        <path
          d="M700 610L790 420"
          stroke="#2BE4C0"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
