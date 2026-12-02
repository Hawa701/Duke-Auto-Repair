import type { ServiceIconName } from "@/components/service-icon";
import generatedServices from "@/lib/generated/services.json";

// Copy for every service page comes from the Duke Auto Repair Website Content
// & UX Guide (revised edition, section 3). URL slugs, titles, descriptions and alt text
// come from the Master SEO Blueprint (section 2). Slugs are public URLs:
// public/.htaccess redirects the retired service URLs to them. The copy
// itself lives in content/services/ (see `services` below).

export type SiloSection = { title: string; body: string };

/** A shop photo. width/height are read from the image file at build time. */
export type GalleryPhoto = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  /** CSS object-position for the crop, e.g. "center 30%". */
  position?: string;
};

export type Service = {
  slug: string;
  href: string;
  /** Menu / card label. */
  name: string;
  /** One-line card description. */
  summary: string;
  icon: ServiceIconName;
  /** Page H1. */
  heading: string;
  /** Exact <title>, meta description and hero image alt from the Master SEO Blueprint. */
  metaTitle: string;
  metaDescription: string;
  imageAlt: string;
  intro: string;
  image: string;
  imagePosition: string;
  sections: SiloSection[];
  banner: string;
  /** Extra shop photos shown under the page copy ("In the shop"). */
  gallery?: GalleryPhoto[];
  /** Certification logos for the sidebar (see components/cert-logos). */
  logos?: ("ase" | "va-safety" | "air-check")[];
  /** Which /services overview group the page is listed under. */
  group: "maintenance" | "repairs" | "inspection";
};

/**
 * The service pages, from content/services/*.json (edited in the admin at
 * admin.dukeautorepair.com). scripts/build-content.mjs checks them and bundles
 * them into lib/generated/services.json before every build, in `order`.
 */
export const services: Service[] = (
  generatedServices as Omit<Service, "href">[]
).map((service) => ({ ...service, href: `/${service.slug}` }));

export const findService = (slug: string) =>
  services.find((item) => item.slug === slug);

// Groupings for the /services overview page.
type ServiceGroup = {
  id: Service["group"];
  title: string;
  label: string;
  description: string;
  image: string;
  imageAlt: string;
  imagePosition: string;
  /** Overview order; pages added later in the admin go after these, by `order`. */
  slugs: string[];
};

const groups: ServiceGroup[] = [
  {
    id: "maintenance",
    title: "Maintenance.",
    label: "Maintenance",
    description:
      "Routine care that keeps small problems from becoming big ones.",
    image: "/images/about/techs-under-hood.jpg",
    imageAlt: "Two Duke Auto technicians working together under the hood",
    imagePosition: "50% 40%",
    slugs: ["oil-change-service", "wheel-alignment", "tire-shop-alexandria", "auto-tune-up"],
  },
  {
    id: "repairs",
    title: "Repairs.",
    label: "Repairs",
    description:
      "Brakes, suspension, climate control and drivetrain, all under one roof.",
    image: "/images/about/brake-tech.jpg",
    imageAlt: "A Duke Auto technician servicing the brakes on a truck",
    imagePosition: "35% 50%",
    slugs: ["mechanic-alexandria-va", "brake-repair", "suspension-repair", "car-ac-repair", "car-heater-repair", "cooling-system-repair", "transmission-repair", "auto-electrical-repair"],
  },
  {
    id: "inspection",
    title: "Diagnostics and inspections.",
    label: "Diagnostics and inspections",
    description:
      "Find out what's wrong, and get your safety and emissions inspections done in one stop.",
    image: "/images/about/diagnostics-portrait.jpg",
    imageAlt: "A Duke Auto technician using a diagnostic tool beside an engine",
    imagePosition: "60% 35%",
    slugs: ["check-engine-light-diagnostic", "virginia-safety-inspection", "virginia-emissions-inspection"],
  },
];

// Each service page picks its group in the admin.
export const serviceGroups = groups.map(({ slugs, ...group }) => {
  const rank = (service: Service) =>
    slugs.includes(service.slug) ? slugs.indexOf(service.slug) : slugs.length;
  return {
    ...group,
    services: services
      .filter((service) => service.group === group.id)
      .sort((a, b) => rank(a) - rank(b)),
  };
});
