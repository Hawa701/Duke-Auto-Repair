import generatedArticles from "@/lib/generated/articles.json";

// Car Tips articles, from section 8 of the Master Website Content & UX Guide.
// Titles without a `body` are listed on the hub as "coming soon" and become
// links automatically once their copy is added.

// Text may use **bold** and [link](/path/) (see components/rich-text.tsx).
export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | {
      type: "list";
      ordered?: boolean;
      items: { label?: string; text: string }[];
    };

export type Article = {
  slug: string;
  /** Page H1 (and the title shown on the Car Tips hub). */
  title: string;
  /** Exact <title> from the Master SEO Blueprint, when it differs from the H1. */
  metaTitle?: string;
  category: string;
  /** ISO date (YYYY-MM-DD). Set when the article is published. */
  date?: string;
  /** Blueprint articles live at the site root (/<slug>/), not /car-tips/. */
  root?: boolean;
  /** Meta description from the Master SEO Blueprint; defaults to the subheading. */
  metaDescription?: string;
  /** Alt text for the article image, from the Master SEO Blueprint. */
  imageAlt?: string;
  subheading?: string;
  image?: string;
  imagePosition?: string;
  body?: ArticleBlock[];
  related?: string[];
};

/**
 * The articles, from content/articles/*.json (edited in the admin at
 * admin.dukeautorepair.com, body in Markdown). scripts/build-content.mjs
 * checks them, turns the Markdown into blocks and bundles them into
 * lib/generated/articles.json before every build, in `order`.
 */
export const articles = generatedArticles as Article[];

export type PublishedArticle = Article &
  Required<Pick<Article, "body" | "subheading" | "image" | "date">>;

export const isPublished = (article: Article): article is PublishedArticle =>
  Boolean(
    article.body?.length && article.subheading && article.image && article.date,
  );

export const publishedArticles = articles.filter(isPublished);

export const findArticle = (slug: string) =>
  articles.find((article) => article.slug === slug);

export const articleHref = (article: Article) =>
  article.root ? `/${article.slug}` : `/car-tips/${article.slug}`;

/** "11-11-2026", the date style used in the content guide. */
export const formatArticleDate = (iso: string) => {
  const [year, month, day] = iso.split("-");
  return `${month}-${day}-${year}`;
};

// "Services by Location" tab on the Car Tips hub. The content guide plans
// SEO pages per neighbourhood (e.g. "Brake Repair in Old Town Alexandria");
// until those are written the tab lists the areas served.
export const serviceAreas = [
  "Old Town Alexandria",
  "Landmark",
  "West End",
  "Seminary Hill",
  "Del Ray",
  "Fairlington",
  "Bradlee",
  "Lincolnia",
];
