import type { IconType } from "react-icons";
import { FaHospital, FaIndustry } from "react-icons/fa";
import {
  FiCheckCircle,
  FiCompass,
  FiCpu,
  FiFileText,
  FiGitBranch,
  FiHeadphones,
  FiHome,
  FiLayers,
  FiMapPin,
  FiShield,
  FiTool,
  FiWifi,
} from "react-icons/fi";

export interface AboutMetric {
  value: string;
  label: string;
}

export interface AboutApproachItem {
  icon: IconType;
  title: string;
  description: string;
}

export interface AboutProcessStep {
  number: string;
  icon: IconType;
  title: string;
  description: string;
}

export interface AboutStandard {
  icon: IconType;
  title: string;
  description: string;
}

export interface AboutSector {
  title: string;
  description: string;
  image: string;
  alt: string;
  icon: IconType;
  featured?: boolean;
}

export const ABOUT_METRICS: ReadonlyArray<AboutMetric> = [
  {
    value: "< 2 hs",
    label: "Tiempo de respuesta técnica",
  },
  {
    value: "100%",
    label: "Técnicos propios certificados, sin tercerización",
  },
  {
    value: "6 meses",
    label: "Garantía escrita en instalaciones",
  },
  {
    value: "3 sectores",
    label: "Hogares, comercios e industrias",
  },
];

export const ABOUT_APPROACH: ReadonlyArray<AboutApproachItem> = [
  {
    icon: FiCompass,
    title: "Ingeniería en sitio",
    description: "Medición real en terreno antes de instalar.",
  },
  {
    icon: FiGitBranch,
    title: "Cableado prolijo",
    description: "Canalización ordenada y puntas identificadas.",
  },
  {
    icon: FiHeadphones,
    title: "Trato directo",
    description: "Hablás con el equipo técnico que ejecutó la obra.",
  },
];

export const ABOUT_PROCESS_STEPS: ReadonlyArray<AboutProcessStep> = [
  {
    number: "1",
    icon: FiMapPin,
    title: "Relevamiento en sitio",
    description:
      "Visitamos el inmueble, evaluamos recorridos físicos, interferencias de señal y puntos críticos de energía y cobertura.",
  },
  {
    number: "2",
    icon: FiLayers,
    title: "Ingeniería y presupuesto claro",
    description:
      "Definimos topología, equipamiento exacto y materiales necesarios en una cotización transparente, sin costos ocultos.",
  },
  {
    number: "3",
    icon: FiTool,
    title: "Instalación certificada y prolija",
    description:
      "Nuestro equipo propio ejecuta el tendido, fusión de fibra, armado de rack y pruebas de rendimiento con instrumental dedicado.",
  },
  {
    number: "4",
    icon: FiCheckCircle,
    title: "Entrega documentada y soporte directo",
    description:
      "Entregamos mapa de red, garantía escrita de 6 meses y canal de asistencia técnica directa sin derivaciones.",
  },
];

export const ABOUT_STANDARDS: ReadonlyArray<AboutStandard> = [
  {
    icon: FiLayers,
    title: "Infraestructura prolija",
    description:
      "Trabajamos con cañerías protegidas, bandejas portacables, pacheras ordenadas y rotulado normalizado en cada extremo para facilitar ampliaciones futuras.",
  },
  {
    icon: FiCpu,
    title: "Equipamiento de marcas líderes probadas",
    description:
      "Seleccionamos switches, routers, puntos de acceso y cámaras de gama profesional probados en exigencias reales de temperatura, distancia y tráfico continuo.",
  },
  {
    icon: FiFileText,
    title: "Documentación de red clara",
    description:
      "Cada obra finaliza con diagrama lógico, registro de bocas e inventario de nodos y accesos para que tu empresa o consorcio conserve el control total.",
  },
  {
    icon: FiShield,
    title: "Soporte directo sin call centers",
    description:
      "Atención técnica local desde Cafayate, con respuesta menor a 2 horas y técnicos propios que conocen exactamente la arquitectura instalada.",
  },
];

export const ABOUT_SECTORS: ReadonlyArray<AboutSector> = [
  {
    title: "Hogares y edificios",
    description:
      "Cobertura Wi-Fi uniforme en todas las plantas, enlaces de fibra doméstica y videovigilancia perimetral confiable.",
    image: "/images/projects/edificio-residencial.webp",
    alt: "Hogares y edificios residenciales conectados con fibra óptica",
    icon: FiHome,
    featured: true,
  },
  {
    title: "Hoteles y comercios",
    description:
      "Redes segmentadas para huéspedes y administración, puntos de cobro estables y monitoreo continuo de áreas comunes.",
    image: "/images/projects/hotel-boutique.webp",
    alt: "Hoteles y comercios en Cafayate con redes Wi-Fi extendidas",
    icon: FiWifi,
    featured: true,
  },
  {
    title: "Plantas industriales y logística",
    description:
      "Troncales de fibra óptica entre naves, conectividad para terminales de inventario y control de accesos.",
    image: "/images/projects/planta-industrial.webp",
    alt: "Plantas industriales y depósitos logísticos con cableado estructurado",
    icon: FaIndustry,
  },
  {
    title: "Salud y educación",
    description:
      "Redes de alta disponibilidad para historias clínicas, aulas conectadas y sistemas críticos sin interrupciones.",
    image: "/images/projects/hospital-regional.webp",
    alt: "Instituciones de salud y educación con conectividad de alta disponibilidad",
    icon: FaHospital,
  },
  {
    title: "Establecimientos rurales",
    description:
      "Enlaces punto a punto de largo alcance para fincas, bodegas y puestos alejados de la traza urbana.",
    image: "/images/projects/establecimiento-rural.webp",
    alt: "Establecimientos rurales y bodegas en los Valles Calchaquíes con enlaces inalámbricos",
    icon: FiCompass,
  },
];
