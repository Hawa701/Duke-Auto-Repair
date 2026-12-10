import type { SiloSection } from "./services";
import generatedVehicles from "@/lib/generated/vehicles.json";

// Vehicle make pages (Master Website Content & UX Guide, section 4; copy from
// the "Vehicle Content Review for Technicians & Developer Guide"; titles,
// descriptions, H1s and alt text from the Master SEO Blueprint, section 3).
//
// Each make lives in content/vehicles/<slug>.json and is edited in the admin
// at admin.dukeautorepair.com (Vehicles). scripts/build-content.mjs checks
// them and bundles them into lib/generated/vehicles.json before every build,
// in `order`. Linked keywords in the copy use [text](/path/) and render bold
// (components/rich-text.tsx).
//
// Every make page is served from the site root (see app/[slug]). Makes the
// shop removed have redirects from their old /vehicles/<brand> URLs to
// /vehicles/ in public/.htaccess.

export type Vehicle = {
  /** Page address at the site root, e.g. "toyota-mechanic". */
  slug: string;
  href: string;
  name: string;
  /** Models listed on the Vehicles page. */
  models: string[];
  heading: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  image: string;
  imageAlt: string;
  imagePosition: string;
  sections: SiloSection[];
  banner: string;
};

export const vehicles: Vehicle[] = (
  generatedVehicles as Omit<Vehicle, "href">[]
).map((vehicle) => ({ ...vehicle, href: `/${vehicle.slug}` }));

export const findVehicle = (slug: string) =>
  vehicles.find((item) => item.slug === slug);

/** Make pages served from the site root (all of them; see app/[slug]). */
export const rootVehicles = vehicles;
