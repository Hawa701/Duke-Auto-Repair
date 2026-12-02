import { business } from "./business";

export type GoogleRatingData = {
  rating: number;
  reviewCount: number;
  mapsUrl: string;
  attributions: { provider: string; uri: string | null }[];
};

/**
 * Review count as shown on the site: rounded down to the nearest ten with a
 * plus (793 -> "790+"), so every badge matches the "790+ reviews" wording in
 * the page copy and stays true as new reviews come in.
 */
export function reviewCountLabel(count: number): string {
  const floor = Math.floor(count / 10) * 10;
  return `${new Intl.NumberFormat("en-US").format(floor)}+`;
}

let configured = false;
let resolvedPlaceId: string | undefined;
let inFlight: Promise<GoogleRatingData> | undefined;

export function readGoogleRating(
  place: google.maps.places.Place,
): GoogleRatingData {
  const phone = place.internationalPhoneNumber?.replace(/\D/g, "");
  const address = place.formattedAddress ?? "";
  const expectedPhone = business.phoneHref.replace(/\D/g, "");
  const street = new RegExp(
    `\\b${business.street.replaceAll(" ", "\\s+")}\\b`,
    "i",
  );
  if (
    phone !== expectedPhone ||
    !street.test(address) ||
    !address.toLowerCase().includes(business.city.toLowerCase())
  ) {
    throw new Error("Google returned a different business listing.");
  }
  if (
    typeof place.rating !== "number" ||
    !Number.isFinite(place.rating) ||
    place.rating < 1 ||
    place.rating > 5 ||
    typeof place.userRatingCount !== "number" ||
    !Number.isInteger(place.userRatingCount) ||
    place.userRatingCount < 0
  ) {
    throw new Error("Google did not return a valid rating and review count.");
  }
  return {
    rating: place.rating,
    reviewCount: place.userRatingCount,
    mapsUrl: place.googleMapsURI || business.googleReviewsUrl,
    attributions: (place.attributions ?? []).flatMap((item) =>
      item.provider ? [{ provider: item.provider, uri: item.providerURI }] : [],
    ),
  };
}

// Shared by every badge. Values stay in memory for the current page session only.
export function loadGoogleRating(
  apiKey: string,
  placeId?: string,
): Promise<GoogleRatingData> {
  if (!apiKey.trim())
    return Promise.reject(new Error("Google Maps API key is not configured."));
  if (inFlight) return inFlight;
  inFlight = (async () => {
    const { importLibrary, setOptions } =
      await import("@googlemaps/js-api-loader");
    if (!configured) {
      setOptions({ key: apiKey, v: "weekly", language: "en", region: "US" });
      configured = true;
    }
    const { Place } = await importLibrary("places");
    let id = placeId?.trim() || resolvedPlaceId;
    if (!id) {
      const { places } = await Place.searchByText({
        textQuery: business.googlePlaceQuery,
        fields: ["id"],
        maxResultCount: 1,
      });
      id = places[0]?.id;
    }
    if (!id)
      throw new Error("Duke Auto Repair's Google listing could not be found.");
    const place = new Place({ id });
    await place.fetchFields({
      fields: [
        "rating",
        "userRatingCount",
        "googleMapsURI",
        "formattedAddress",
        "internationalPhoneNumber",
      ],
    });
    const rating = readGoogleRating(place);
    resolvedPlaceId = id;
    return rating;
  })().finally(() => {
    inFlight = undefined;
  });
  return inFlight;
}

export type GoogleReview = {
  id: string;
  name: string;
  photo: string | null;
  profileUrl: string | null;
  rating: number;
  text: string;
  when: string;
};

/**
 * Up to five reviews chosen by Google (the Places API limit). Kept separate
 * from loadGoogleRating so only the Reviews page asks for review text.
 */
export async function loadGoogleReviews(
  apiKey: string,
  placeId?: string,
): Promise<GoogleReview[]> {
  // Resolves (and verifies) the listing through the shared rating request.
  await loadGoogleRating(apiKey, placeId);
  const { importLibrary } = await import("@googlemaps/js-api-loader");
  const { Place } = await importLibrary("places");
  const place = new Place({ id: resolvedPlaceId! });
  await place.fetchFields({ fields: ["reviews"] });
  return readGoogleReviews(place);
}

export function readGoogleReviews(
  place: google.maps.places.Place,
): GoogleReview[] {
  return (place.reviews ?? []).flatMap((review, index) => {
    const text = review.text?.trim();
    const name = review.authorAttribution?.displayName?.trim();
    const rating = review.rating;
    if (!text || !name || typeof rating !== "number" || rating < 1 || rating > 5)
      return [];
    return [
      {
        id: `${name}-${review.publishTime?.getTime() ?? index}`,
        name,
        photo: review.authorAttribution?.photoURI ?? null,
        profileUrl: review.authorAttribution?.uri ?? null,
        rating,
        text,
        when: review.relativePublishTimeDescription ?? "",
      },
    ];
  });
}
