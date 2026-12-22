import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CustomPageView, { customPageMetadata } from "@/components/custom-page";
import { promotionPages } from "@/lib/custom-pages";

// Pages admins add under /promotions/ (admin → Pages, location
// "Promotions"), e.g. /promotions/inspection/.

export const dynamicParams = false;

export function generateStaticParams() {
  return promotionPages.map(({ slug }) => ({ slug }));
}

const find = async (params: PageProps<"/promotions/[slug]">["params"]) => {
  const { slug } = await params;
  return promotionPages.find((page) => page.slug === slug);
};

export async function generateMetadata({
  params,
}: PageProps<"/promotions/[slug]">): Promise<Metadata> {
  const page = await find(params);
  return page ? customPageMetadata(page) : {};
}

export default async function PromotionPage({
  params,
}: PageProps<"/promotions/[slug]">) {
  const page = await find(params);
  if (!page) notFound();
  return <CustomPageView page={page} />;
}
