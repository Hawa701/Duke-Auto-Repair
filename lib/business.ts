import details from "@/content/business.json";

/*
 * Business details. The parts the shop changes (phone, email, hours, labor
 * rate, booking link, warranty, Google rating snapshot) live in
 * content/business.json and are edited in the admin at
 * admin.dukeautorepair.com; every format the site needs is worked out here.
 */

type HoursRow = (typeof details.hours)[number];

/** "08:00" -> "8:00 AM" (long) or "8AM" (compact). */
function clock(time: string, compact = false) {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours < 12 ? "AM" : "PM";
  const hour = hours % 12 || 12;
  if (compact) return `${hour}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}${suffix}`;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

const openRows = details.hours.filter((row: HoursRow) => !row.closed);
/** "Mon–Fri 8AM–6PM | Sat 8AM–4PM" */
const compactHours = (separator: string) =>
  openRows
    .map((row: HoursRow) => `${row.short}${separator}${clock(row.opens, true)}–${clock(row.closes, true)}`)
    .join(" | ");

const digits = details.phone.replace(/\D/g, "");
const [area, prefix, line] = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)];

export const business = {
  name: "Duke Auto Repair & Service",
  shortName: "Duke Auto Repair",
  siteUrl: "https://www.dukeautorepair.com",
  street: "5220 Duke St",
  city: "Alexandria",
  region: "VA",
  postalCode: "22304",
  country: "United States",
  address: "5220 Duke St, Alexandria, VA 22304, United States",
  shortAddress: "5220 Duke St, Alexandria, VA 22304",
  phoneDisplay: `+1 (${area}) ${prefix}-${line}`,
  phoneLocal: `(${area}) ${prefix}-${line}`,
  phoneInternational: `+1 ${area}-${prefix}-${line}`,
  phoneE164: `+1${digits}`,
  phoneHref: `tel:+1${digits}`,
  smsHref: `sms:+1${digits}`,
  email: details.email,
  emailHref: `mailto:${details.email}`,
  hoursDisplay: compactHours(": "),
  hours: details.hours.map((row: HoursRow) => ({
    days: row.days,
    short: row.short,
    time: row.closed ? "Closed" : `${clock(row.opens)} – ${clock(row.closes)}`,
  })),
  /** schema.org openingHoursSpecification (app/layout.tsx). */
  openingHours: openRows.map((row: HoursRow) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: row.dayOfWeek.length === 1 ? row.dayOfWeek[0] : row.dayOfWeek,
    opens: row.opens,
    closes: row.closes,
  })),
  // Content & UX Guide (revised), section 1: utility bar centre text, using
  // the same hours as everywhere else (and the Google Business Profile).
  inspectionHours: `${details.inspectionLabel}: ${compactHours(" ")}`,
  laborRate: details.laborRate,
  paymentMethods: [
    "Debit and credit cards",
    "Contactless payments",
    "Online payments",
    "Cash",
    "Financing when available",
  ],
  // Revised guide: parts 24/24, labor 12/12; the word "Nationwide" is retired.
  warranty: details.warranty,

  // Taken from the Google Business listing pin. The brief's sample schema
  // used 38.8130, -77.1350, which lands roughly a kilometre west of the shop.
  geo: { latitude: 38.8120819, longitude: -77.1225839 },
  // Shopgenie tracking link for the site's "Book an Appointment" buttons
  // (client's final comments). It resolves to the booking page tagged
  // utm_medium=website, so bookings from the site are attributed.
  bookingUrl: details.bookingUrl,
  googleMapsUrl: "https://www.google.com/maps?cid=6996727418227818346",
  directionsUrl:
    "https://www.google.com/maps/dir/?api=1&destination=Duke+Auto+Repair+%26+Service,+5220+Duke+St,+Alexandria,+VA+22304",
  googleMapsEmbedUrl:
    "https://www.google.com/maps?q=Duke+Auto+Repair+%26+Service,+5220+Duke+St,+Alexandria,+VA+22304&output=embed",
  googleReviewsUrl:
    "https://www.google.com/maps/place/Duke+Auto+Repair+%26+Service/@38.8120819,-77.1225839,17z/data=!4m8!3m7!1s0x89b7b234dc40aa19:0x61195e8441b47f6a!8m2!3d38.8120819!4d-77.1225839!9m1!1b1!16s%2Fg%2F1tdjxxhd?entry=ttu&g_ep=EgoyMDI2MTAxMy4wIKXMDSoASAFQAw%3D%3D",
  googlePlaceQuery:
    "Duke Auto Repair and Service, 5220 Duke St, Alexandria, VA 22304",
};

// Content & UX Guide (revised), section 2: Meet The Team.
export const team = [
  { name: "Simon Gebrehiwot", role: "Founder" },
  { name: "Yoseph Beyene", role: "General Manager" },
  { name: "Sophia Gebrehiwot", role: "Administration Head" },
  { name: "Julio Hernandez", role: "Service Manager" },
  { name: "Hans Degraaf", role: "Management Advisor" },
];

// Content & UX Guide (revised), section 2: Our Certifications & Awards.
export const certifications = [
  "ASE Certified Technicians",
  "DEQ Certified Emissions Repair Facility",
  "VA State Safety Inspection Certified Station",
  "VA Emissions Inspection Certified Station",
  "Top Rated Business by CARFAX (2022–2025)",
];

/**
 * Third-party slots. Anything left empty stays hidden on the site, so these
 * can be filled in later without touching any component.
 */
export const integrations: {
  /** Google Tag Manager container (GA4, Meta Pixel and Google Ads run inside it). */
  gtmId: string;
  /** Shopgenie customer history portal ("Customer Dashboard" link). */
  customerPortalUrl: string;
  /**
   * Shopgenie embed (searchgenie.js), from the shop's Shopgenie dashboard:
   * opens the booking tool in a popup for buttons tagged
   * `shopgenie-book-appt-btn`, and shows the "Text us" (Jasmine webchat)
   * bubble bottom-right. `shop` is the data-shop value from that code.
   */
  shopgenie: { src: string; shop: string } | null;
  /**
   * Open the booking tool in Shopgenie's popup instead of following the
   * button's link. Shopgenie's popup builds its own booking address and
   * ignores the link, so with this on the tracking links (bookingUrl and the
   * coupon links) are not used. Off: buttons open the tracking link in a new
   * tab. The "Text us" chat bubble works either way.
   */
  bookingPopup: boolean;
  /** Where the Request a Quote form posts: public/send-quote.php emails it to the shop. */
  quoteFormAction: string;
} = {
  gtmId: "GTM-WTM6LHS2",
  customerPortalUrl: "",
  shopgenie: {
    src: "https://embed.shopgenie.io/searchgenie.js",
    shop: "duke-auto-repair-service-3821814384",
  },
  bookingPopup: false,
  quoteFormAction: "/send-quote.php",
};

/** Class list for a "Book an Appointment" link, adding Shopgenie's popup hook when enabled. */
export const withBookingPopup = (className: string) =>
  integrations.bookingPopup ? `${className} shopgenie-book-appt-btn` : className;
