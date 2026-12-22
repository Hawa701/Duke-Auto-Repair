import generatedPages from "@/lib/generated/pages.json";

/**
 * Pages admins add in the admin (admin.dukeautorepair.com → Pages), from
 * content/pages/*.json via lib/generated/pages.json. Each one lives either
 * under /promotions/ (app/promotions/[slug]) or at the site root
 * (app/[slug]), e.g. /promotions/inspection/.
 */
export type CustomPage = {
  location: "promotions" | "root";
  slug: string;
  /** Full address with slashes, e.g. "/promotions/inspection/". */
  path: string;
  title: string;
  metaTitle?: string;
  metaDescription?: string;
  /** Text under the headline; supports **bold** and [links](/path/). */
  intro: string;
  image: string;
  imageAlt?: string;
  imagePosition: string;
  /** Promo codes of coupons shown with Claim buttons. */
  coupons: string[];
  sections: { title: string; body: string }[];
  buttonLabel?: string;
  buttonLink?: string;
  /** Keep out of Google and the sitemap (e.g. a page only for one ad). */
  hideFromSearch: boolean;
};

export const customPages = generatedPages as CustomPage[];

export const promotionPages = customPages.filter((page) => page.location === "promotions");
export const rootCustomPages = customPages.filter((page) => page.location === "root");
