import type { Metadata } from "next";
import PageHeader from "./page-header";
import CouponCard from "./coupon-card";
import CouponClaim, { ClaimCouponButton } from "./coupon-claim";
import RichText, { plainText } from "./rich-text";
import Icon from "./icon";
import { business, withBookingPopup } from "@/lib/business";
import { couponsForCodes } from "@/lib/coupons";
import type { CustomPage } from "@/lib/custom-pages";
import "./custom-page.css";

/** Text from the admin: a blank line starts a new paragraph. */
function Paragraphs({ text }: { text: string }) {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph, index) => (
      <p key={index}>
        <RichText text={paragraph.replace(/\s*\n\s*/g, " ")} />
      </p>
    ));
}

export function customPageMetadata(page: CustomPage): Metadata {
  return {
    title: page.metaTitle ? { absolute: page.metaTitle } : page.title,
    description: page.metaDescription || plainText(page.intro),
    alternates: { canonical: page.path },
    ...(page.hideFromSearch ? { robots: { index: false, follow: true } } : {}),
  };
}

/**
 * A page made in the admin (Pages): headline over a photo, intro text,
 * optional coupons with Claim buttons (the same pop-up and email as the
 * Coupons page), optional sections and a call-to-action button.
 */
export default function CustomPageView({ page }: { page: CustomPage }) {
  const coupons = couponsForCodes(page.coupons);
  const buttonLink = page.buttonLink || business.bookingUrl;
  const external = /^https?:\/\//.test(buttonLink);
  const isBooking = buttonLink.includes("booking.shopgenie.io");
  const breadcrumbs =
    page.location === "promotions"
      ? [{ href: "/", label: "Home" }, { href: "/promotions", label: "Promotions" }]
      : [{ href: "/", label: "Home" }];

  return (
    <div className="custom-page">
      <PageHeader
        title={page.title}
        description={page.intro.split(/\n\s*\n/)[0].trim()}
        breadcrumb={page.title}
        breadcrumbs={breadcrumbs}
        image={page.image}
        imageAlt={page.imageAlt ?? ""}
        imagePosition={page.imagePosition}
        compact
      />
      <section className="custom-page__body">
        <div className="wrap">
          {page.intro.split(/\n\s*\n/).length > 1 && (
            <div className="custom-page__intro">
              <Paragraphs text={page.intro.split(/\n\s*\n/).slice(1).join("\n\n")} />
            </div>
          )}

          {page.coupons.length > 0 && coupons.length === 0 && (
            <div className="custom-page__ended" role="status">
              <strong>This offer has ended.</strong> See our{" "}
              <a href="/promotions/">current coupons</a> or call{" "}
              <a href={business.phoneHref}>{business.phoneLocal}</a>.
            </div>
          )}

          {coupons.length > 0 && (
            <ul
              className={`custom-page__coupons${coupons.length === 1 ? " is-single" : ""}`}
              aria-label="Coupons"
            >
              {coupons.map((coupon) => (
                <li key={coupon.code}>
                  <CouponCard coupon={coupon} id={`coupon-${coupon.id}`}>
                    <ClaimCouponButton
                      code={coupon.code}
                      label={`${coupon.value} ${coupon.title}`}
                    />
                  </CouponCard>
                </li>
              ))}
            </ul>
          )}

          {page.sections.map((section) => (
            <div className="custom-page__section" key={section.title}>
              <h2>{section.title}</h2>
              <Paragraphs text={section.body} />
            </div>
          ))}

          <div className="custom-page__cta">
            <a
              href={buttonLink}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className={isBooking ? withBookingPopup("btn btn-y") : "btn btn-y"}
            >
              {page.buttonLabel || "Book an Appointment"}
              <Icon name="arrow" />
            </a>
            <a href={business.phoneHref} className="btn btn-n">
              Call {business.phoneLocal}
            </a>
          </div>
        </div>
      </section>
      {coupons.length > 0 && <CouponClaim />}
    </div>
  );
}
