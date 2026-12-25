// Admin for dukeautorepair.com (Sveltia CMS), served at admin.dukeautorepair.com.
// Every save commits to the GitHub repo; the "Build and deploy" GitHub Action
// then checks the content, builds the site and uploads it (about 3–5 min).
// Field rules here mirror the checks in scripts/build-content.mjs.
//
// This is a .js file (not the usual config.yml) because SiteGround's server
// refuses to serve .yml/.yaml/.toml files. index.html passes it to
// CMS.init() with load_config_file: false.
window.DUKE_CMS_CONFIG = {
  "backend": {
    "name": "github",
    "repo": "Hawa701/Duke-Auto-Repair",
    "branch": "main",
    "commit_messages": {
      "create": "Admin: add {{collection}} “{{slug}}”",
      "update": "Admin: update {{collection}} “{{slug}}”",
      "delete": "Admin: delete {{collection}} “{{slug}}”",
      "uploadMedia": "Admin: upload “{{path}}”",
      "deleteMedia": "Admin: delete “{{path}}”"
    }
  },
  "site_url": "https://dukeautorepair.com",
  "display_url": "https://dukeautorepair.com",
  "app_title": "Duke Auto CMS",
  "logo": {
    "src": "https://admin.dukeautorepair.com/logo.png"
  },
  "media_folder": "public/images",
  "public_folder": "/images",
  "media_libraries": {
    "all": {
      "transformations": {
        "raster_image": {
          "format": "webp",
          "quality": 80,
          "width": 1600,
          "height": 1600
        }
      }
    }
  },
  "slug": {
    "encoding": "ascii",
    "clean_accents": true
  },
  "collections": [
    {
      "name": "settings",
      "label": "Business details & coupons",
      "icon": "storefront",
      "editor": {
        "preview": false
      },
      "files": [
        {
          "name": "business",
          "label": "Hours, phone & Google rating",
          "file": "content/business.json",
          "format": "json",
          "fields": [
            {
              "name": "phone",
              "label": "Phone number",
              "hint": "Like (703) 212-0608. Used for every call and text button and the site's search listing. (The two email scripts, send-quote.php and send-coupons.php, have their own copy.)",
              "pattern": [
                "^\\(\\d{3}\\) \\d{3}-\\d{4}$",
                "Use the format (703) 212-0608"
              ]
            },
            {
              "name": "email",
              "label": "Email"
            },
            {
              "name": "hours",
              "label": "Opening hours",
              "hint": "One row per group of days. Times use 24-hour format (08:00, 18:00). Every page, the top bar and Google's search listing use these.",
              "widget": "list",
              "summary": "{{fields.short}}: {{fields.opens}}–{{fields.closes}}",
              "fields": [
                {
                  "name": "days",
                  "label": "Days (long)",
                  "hint": "e.g. Monday – Friday"
                },
                {
                  "name": "short",
                  "label": "Days (short)",
                  "hint": "e.g. Mon–Fri"
                },
                {
                  "name": "dayOfWeek",
                  "label": "Which days",
                  "widget": "select",
                  "multiple": true,
                  "options": [
                    "Monday",
                    "Tuesday",
                    "Wednesday",
                    "Thursday",
                    "Friday",
                    "Saturday",
                    "Sunday"
                  ]
                },
                {
                  "name": "closed",
                  "label": "Closed these days",
                  "widget": "boolean",
                  "default": false
                },
                {
                  "name": "opens",
                  "label": "Opens (24-hour)",
                  "required": false,
                  "pattern": [
                    "^(|([01]\\d|2[0-3]):[0-5]\\d)$",
                    "Use 24-hour time like 08:00"
                  ]
                },
                {
                  "name": "closes",
                  "label": "Closes (24-hour)",
                  "required": false,
                  "pattern": [
                    "^(|([01]\\d|2[0-3]):[0-5]\\d)$",
                    "Use 24-hour time like 18:00"
                  ]
                }
              ]
            },
            {
              "name": "inspectionLabel",
              "label": "Top bar label before the hours",
              "hint": "Shown as \"<this>: Mon–Fri 8AM–6PM | Sat 8AM–4PM\"."
            },
            {
              "name": "laborRate",
              "label": "Labor rate",
              "hint": "e.g. $165/hr"
            },
            {
              "name": "bookingUrl",
              "label": "Booking link (Book an Appointment buttons)",
              "hint": "The Shopgenie tracking link."
            },
            {
              "name": "warranty",
              "label": "Warranty wording",
              "widget": "object",
              "fields": [
                {
                  "name": "short",
                  "label": "Short",
                  "hint": "e.g. 24-Month / 24K-Mile"
                },
                {
                  "name": "long",
                  "label": "Long",
                  "hint": "e.g. 24-Month / 24",
                  "000-Mile Warranty": null
                },
                {
                  "name": "parts",
                  "label": "Parts"
                },
                {
                  "name": "labor",
                  "label": "Labor"
                }
              ]
            },
            {
              "name": "googleRating",
              "label": "Google rating (backup)",
              "hint": "Shown only if the live Google rating can't load. Badges round the count down to the nearest ten (793 shows as 790+).",
              "widget": "object",
              "fields": [
                {
                  "name": "rating",
                  "label": "Rating",
                  "widget": "number",
                  "value_type": "float",
                  "min": 1,
                  "max": 5,
                  "step": 0.1
                },
                {
                  "name": "reviewCount",
                  "label": "Number of reviews",
                  "widget": "number",
                  "value_type": "int",
                  "min": 1
                }
              ]
            }
          ]
        },
        {
          "name": "coupons",
          "label": "Coupons",
          "file": "public/coupon-offers.json",
          "format": "json",
          "fields": [
            {
              "name": "senderEmail",
              "label": "Coupon emails are sent from",
              "hint": "Must be a real mailbox on the SiteGround account (Site Tools → Email → Accounts), or emails may not be delivered. Also shown on the claim form and thank-you page.",
              "pattern": [
                "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
                "Enter an email address"
              ]
            },
            {
              "name": "shopCopyEmail",
              "label": "Shop's copy of each coupon email goes to",
              "hint": "Gets a hidden copy (BCC) of every coupon sent, to track leads.",
              "pattern": [
                "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
                "Enter an email address"
              ]
            },
            {
              "name": "coupons",
              "label": "Coupons",
              "hint": "Shown on the Coupons page in this order, grouped into rows. The claim email uses the same details.",
              "widget": "list",
              "summary": "{{fields.value}} {{fields.title}} ({{fields.code}})",
              "fields": [
                {
                  "name": "id",
                  "label": "ID",
                  "hint": "Short name for the coupon's page anchor, lowercase with hyphens (e.g. winter-safety). Don't change it for existing coupons; other pages link to it.",
                  "pattern": [
                    "^[a-z0-9]+(?:-[a-z0-9]+)*$",
                    "Lowercase words joined by hyphens"
                  ]
                },
                {
                  "name": "code",
                  "label": "Promo code",
                  "pattern": [
                    "^[A-Z0-9]+$",
                    "Capital letters and numbers only"
                  ]
                },
                {
                  "name": "group",
                  "label": "Row",
                  "widget": "select",
                  "options": [
                    {
                      "label": "Winter Campaign Specials (red, top)",
                      "value": "winter"
                    },
                    {
                      "label": "Winter Driving & Inspection Specials (red, middle)",
                      "value": "winter-driving"
                    },
                    {
                      "label": "First-Visit & Everyday Coupons (yellow, bottom)",
                      "value": "evergreen"
                    }
                  ]
                },
                {
                  "name": "value",
                  "label": "Price header",
                  "hint": "e.g. $49.95 or $50 Off"
                },
                {
                  "name": "title",
                  "label": "Title"
                },
                {
                  "name": "label",
                  "label": "Short name in the claim form and email",
                  "hint": "e.g. Winter Safety Check ($49.95)"
                },
                {
                  "name": "detail",
                  "label": "Description",
                  "widget": "text"
                },
                {
                  "name": "expires",
                  "label": "Expires",
                  "hint": "e.g. February 27, 2027. Leave empty for no expiration.",
                  "required": false
                },
                {
                  "name": "terms",
                  "label": "Fine print",
                  "widget": "text"
                },
                {
                  "name": "booking",
                  "label": "How to book (email)",
                  "widget": "text"
                },
                {
                  "name": "bookingUrl",
                  "label": "ShopGenie link for this offer"
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "name": "services",
      "label": "Service pages",
      "label_singular": "Service page",
      "icon": "build",
      "folder": "content/services",
      "format": "json",
      "extension": "json",
      "create": true,
      "delete": false,
      "identifier_field": "name",
      "slug": "{{fields.slug}}",
      "summary": "{{name}}  —  /{{slug}}/",
      "sortable_fields": [
        "order",
        "name"
      ],
      "editor": {
        "preview": false
      },
      "fields": [
        {
          "name": "slug",
          "label": "Page address",
          "hint": "The page's URL, e.g. brake-repair for dukeautorepair.com/brake-repair/. Don't change it on a live page; Google and other pages link to it.",
          "pattern": [
            "^[a-z0-9]+(?:-[a-z0-9]+)*$",
            "Lowercase words joined by hyphens"
          ]
        },
        {
          "name": "order",
          "label": "Menu order",
          "widget": "number",
          "value_type": "int",
          "hint": "Lower numbers come first in the menu and footer."
        },
        {
          "name": "group",
          "label": "Services page group",
          "widget": "select",
          "options": [
            {
              "label": "Maintenance",
              "value": "maintenance"
            },
            {
              "label": "Repairs",
              "value": "repairs"
            },
            {
              "label": "Diagnostics and inspections",
              "value": "inspection"
            }
          ]
        },
        {
          "name": "name",
          "label": "Name (menu and cards)"
        },
        {
          "name": "summary",
          "label": "One-line card description"
        },
        {
          "name": "icon",
          "label": "Icon",
          "widget": "select",
          "options": [
            "oil",
            "fluids",
            "battery",
            "brakes",
            "suspension",
            "air-conditioning",
            "heating",
            "alignment",
            "diagnostics",
            "inspection",
            "tire",
            "transmission",
            "wrench",
            "tune-up"
          ]
        },
        {
          "name": "metaTitle",
          "label": "SEO title (browser tab and Google)"
        },
        {
          "name": "metaDescription",
          "label": "SEO description",
          "widget": "text"
        },
        {
          "name": "heading",
          "label": "Page headline (H1)"
        },
        {
          "name": "intro",
          "label": "Intro",
          "widget": "text",
          "hint": "Use **bold** and [link text](/page-address/) for links."
        },
        {
          "name": "image",
          "label": "Hero photo",
          "widget": "image"
        },
        {
          "name": "imageAlt",
          "label": "Hero photo alt text",
          "hint": "Describe the photo for Google and screen readers."
        },
        {
          "name": "imagePosition",
          "label": "Hero photo focus",
          "hint": "Which part of the photo to keep when it's cropped, e.g. \"center 40%\" (lower % = nearer the top).",
          "default": "center 50%"
        },
        {
          "name": "logos",
          "label": "Certification logos in the sidebar",
          "widget": "select",
          "multiple": true,
          "required": false,
          "options": [
            {
              "label": "ASE",
              "value": "ase"
            },
            {
              "label": "Virginia safety inspection",
              "value": "va-safety"
            },
            {
              "label": "Virginia Air Check (emissions)",
              "value": "air-check"
            }
          ]
        },
        {
          "name": "gallery",
          "label": "Shop photos (\"In the shop\")",
          "hint": "Any number works; portrait photos are fine.",
          "widget": "list",
          "required": false,
          "summary": "{{fields.alt}}",
          "fields": [
            {
              "name": "src",
              "label": "Photo",
              "widget": "image"
            },
            {
              "name": "alt",
              "label": "Alt text"
            },
            {
              "name": "position",
              "label": "Photo focus",
              "required": false,
              "hint": "Optional",
              "e.g. \"center 30%\".": null
            }
          ]
        },
        {
          "name": "sections",
          "label": "Sections",
          "widget": "list",
          "summary": "{{fields.title}}",
          "fields": [
            {
              "name": "title",
              "label": "Heading (H2)"
            },
            {
              "name": "body",
              "label": "Text",
              "widget": "text",
              "hint": "Use **bold** and [link text](/page-address/) for links."
            }
          ]
        },
        {
          "name": "banner",
          "label": "Bottom banner line"
        }
      ]
    },
    {
      "name": "vehicles",
      "label": "Vehicles",
      "label_singular": "Vehicle",
      "icon": "directions_car",
      "folder": "content/vehicles",
      "format": "json",
      "extension": "json",
      "create": true,
      "delete": true,
      "identifier_field": "name",
      "slug": "{{fields.slug}}",
      "summary": "{{name}}  —  /{{slug}}/",
      "sortable_fields": [
        "order",
        "name"
      ],
      "editor": {
        "preview": false
      },
      "fields": [
        {
          "name": "slug",
          "label": "Page address",
          "hint": "The page's URL, e.g. toyota-mechanic for dukeautorepair.com/toyota-mechanic/. Don't change it on a live page; Google and other pages link to it.",
          "pattern": [
            "^[a-z0-9]+(?:-[a-z0-9]+)*$",
            "Lowercase words joined by hyphens"
          ]
        },
        {
          "name": "order",
          "label": "Order",
          "widget": "number",
          "value_type": "int",
          "default": 1000,
          "hint": "Lower numbers come first on the Vehicles page and in the menu."
        },
        {
          "name": "name",
          "label": "Make",
          "hint": "As shown in the menu and on the Vehicles page, e.g. Toyota or Chevy."
        },
        {
          "name": "models",
          "label": "Models",
          "widget": "list",
          "hint": "Shown under the make on the Vehicles page, e.g. Camry, Corolla, RAV4.",
          "field": {
            "name": "model",
            "label": "Model",
            "widget": "string"
          }
        },
        {
          "name": "metaTitle",
          "label": "SEO title (browser tab and Google)"
        },
        {
          "name": "metaDescription",
          "label": "SEO description",
          "widget": "text"
        },
        {
          "name": "heading",
          "label": "Page headline (H1)",
          "hint": "e.g. Toyota Repair and Service in Alexandria, VA"
        },
        {
          "name": "intro",
          "label": "Intro",
          "widget": "text",
          "hint": "Use **bold** and [link text](/page-address/) for links."
        },
        {
          "name": "image",
          "label": "Photo",
          "widget": "image"
        },
        {
          "name": "imageAlt",
          "label": "Photo alt text",
          "hint": "Describe the photo for Google and screen readers."
        },
        {
          "name": "imagePosition",
          "label": "Photo focus",
          "default": "center 50%",
          "hint": "Which part of the photo to keep when it's cropped, e.g. \"center 40%\" (lower % = nearer the top)."
        },
        {
          "name": "sections",
          "label": "Sections",
          "widget": "list",
          "summary": "{{fields.title}}",
          "fields": [
            {
              "name": "title",
              "label": "Heading (H2)"
            },
            {
              "name": "body",
              "label": "Text",
              "widget": "text",
              "hint": "Use **bold** and [link text](/page-address/) for links."
            }
          ]
        },
        {
          "name": "banner",
          "label": "Bottom banner line",
          "hint": "e.g. Precision Performance – Toyota Care at Duke Auto Repair."
        }
      ]
    },
    {
      "name": "pages",
      "label": "Pages",
      "label_singular": "Page",
      "icon": "note_add",
      "description": "Extra pages, such as a coupon landing page at dukeautorepair.com/promotions/inspection/. A new page goes live about 5 minutes after you save.",
      "folder": "content/pages",
      "format": "json",
      "extension": "json",
      "create": true,
      "delete": true,
      "identifier_field": "title",
      "slug": "{{fields.location}}-{{fields.slug}}",
      "summary": "{{title}}",
      "sortable_fields": [
        "title",
        "slug"
      ],
      "editor": {
        "preview": false
      },
      "fields": [
        {
          "name": "location",
          "label": "Where the page lives",
          "widget": "select",
          "default": "promotions",
          "options": [
            {
              "label": "Promotions (/promotions/…)",
              "value": "promotions"
            },
            {
              "label": "Site root (/…)",
              "value": "root"
            }
          ],
          "hint": "Promotions: dukeautorepair.com/promotions/page-address/. Site root: dukeautorepair.com/page-address/."
        },
        {
          "name": "slug",
          "label": "Page address",
          "hint": "The last part of the URL, e.g. brake_coupon for dukeautorepair.com/promotions/brake_coupon/. Lowercase letters and numbers, joined by - or _. Don't change it once the page is shared; use Short links to forward an old address.",
          "pattern": [
            "^[a-z0-9]+(?:[-_][a-z0-9]+)*$",
            "Lowercase letters and numbers, joined by - or _"
          ]
        },
        {
          "name": "title",
          "label": "Page headline (H1)",
          "hint": "e.g. $40 Off Brake Pads & Rotors"
        },
        {
          "name": "metaTitle",
          "label": "SEO title (browser tab and Google)",
          "required": false,
          "hint": "Leave empty to use the headline."
        },
        {
          "name": "metaDescription",
          "label": "SEO description",
          "widget": "text",
          "required": false,
          "hint": "One or two sentences for Google. Leave empty to use the intro."
        },
        {
          "name": "intro",
          "label": "Intro",
          "widget": "text",
          "hint": "The first paragraph shows under the headline; a blank line starts a new paragraph below it. Write `**bold**` for bold and `[link text](/page-address/)` for a link."
        },
        {
          "name": "image",
          "label": "Photo",
          "widget": "image",
          "hint": "Wide photo for the top of the page (about 1600 px wide)."
        },
        {
          "name": "imageAlt",
          "label": "Photo alt text",
          "required": false,
          "hint": "Describe the photo for Google and screen readers."
        },
        {
          "name": "imagePosition",
          "label": "Photo focus",
          "default": "center 50%",
          "required": false,
          "hint": "Which part of the photo to keep when it's cropped, e.g. center 30% (higher) or center 70% (lower)."
        },
        {
          "name": "coupons",
          "label": "Coupons on this page",
          "widget": "list",
          "required": false,
          "hint": "Promo codes from Business details & coupons → Coupons, e.g. VAINSP5. Each shows as a coupon card with a Claim button.",
          "field": {
            "name": "code",
            "label": "Promo code",
            "widget": "string"
          }
        },
        {
          "name": "sections",
          "label": "Sections",
          "widget": "list",
          "required": false,
          "label_singular": "section",
          "summary": "{{fields.title}}",
          "fields": [
            {
              "name": "title",
              "label": "Heading"
            },
            {
              "name": "body",
              "label": "Text",
              "widget": "text",
              "hint": "A blank line starts a new paragraph. Write `**bold**` for bold and `[link text](/page-address/)` for a link."
            }
          ]
        },
        {
          "name": "buttonLabel",
          "label": "Button text",
          "required": false,
          "default": "Book an Appointment"
        },
        {
          "name": "buttonLink",
          "label": "Button link",
          "required": false,
          "hint": "Leave empty for online booking. Or a page address like /contact/, a full https:// link, or tel:+17032120608.",
          "pattern": [
            "^(/|https?://|tel:|mailto:)",
            "Start with /, https://, tel: or mailto:"
          ]
        },
        {
          "name": "hideFromSearch",
          "label": "Hide from Google",
          "widget": "boolean",
          "default": false,
          "required": false,
          "hint": "Turn on for pages only meant for one ad or flyer. They still work, but stay out of Google and the sitemap."
        }
      ]
    },
    {
      "name": "links",
      "label": "Short links",
      "label_singular": "Short link",
      "icon": "link",
      "description": "Addresses that forward to another page (a permanent 301 redirect), e.g. dukeautorepair.com/promotions/aligment_coupon → /promotions/alignment_coupon/. Good for flyers, ads and fixing misspelled links.",
      "folder": "content/links",
      "format": "json",
      "extension": "json",
      "create": true,
      "delete": true,
      "identifier_field": "from",
      "slug": "{{fields.from}}",
      "summary": "{{fields.from}}  →  {{fields.to}}",
      "sortable_fields": [
        "from"
      ],
      "editor": {
        "preview": false
      },
      "fields": [
        {
          "name": "from",
          "label": "Short link",
          "hint": "The address after dukeautorepair.com/, e.g. promotions/brake_coupon or winter. Letters, numbers, - and _, with / between parts. It can't be an address that is already a page.",
          "pattern": [
            "^/?[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*/?$",
            "Letters, numbers, - and _, with / between parts"
          ]
        },
        {
          "name": "to",
          "label": "Forwards to",
          "hint": "A page on the site, like /promotions/ or /brake-repair/, or a full https:// link to another site.",
          "pattern": [
            "^(/|https?://)\\S*$",
            "Start with / or https://, no spaces"
          ]
        },
        {
          "name": "note",
          "label": "Note (for admins)",
          "required": false,
          "hint": "Where the link is used, e.g. 'Winter flyer 2026'. Not shown on the site."
        }
      ]
    },
    {
      "name": "articles",
      "label": "Car Tips articles",
      "label_singular": "Article",
      "icon": "article",
      "folder": "content/articles",
      "format": "json",
      "extension": "json",
      "create": true,
      "delete": true,
      "identifier_field": "title",
      "slug": "{{fields.slug}}",
      "summary": "{{title}}  ({{date}})",
      "sortable_fields": [
        "date",
        "title",
        "order"
      ],
      "editor": {
        "preview": false
      },
      "fields": [
        {
          "name": "slug",
          "label": "Page address",
          "hint": "e.g. why-are-my-brakes-squeaking. Don't change it once the article is live.",
          "pattern": [
            "^[a-z0-9]+(?:-[a-z0-9]+)*$",
            "Lowercase words joined by hyphens"
          ]
        },
        {
          "name": "order",
          "label": "Order",
          "widget": "number",
          "value_type": "int",
          "default": 1000,
          "hint": "Only used for articles without a date."
        },
        {
          "name": "root",
          "label": "Address at the site root",
          "widget": "boolean",
          "default": true,
          "required": false,
          "hint": "On = dukeautorepair.com/<address>/. Off = dukeautorepair.com/car-tips/<address>/."
        },
        {
          "name": "title",
          "label": "Title (H1)"
        },
        {
          "name": "metaTitle",
          "label": "SEO title",
          "required": false,
          "hint": "Leave empty to use the title."
        },
        {
          "name": "category",
          "label": "Category",
          "widget": "select",
          "options": [
            "AC & Heating",
            "Auto Maintenance",
            "Battery & Electrical",
            "Brakes",
            "Check Engine & Diagnostics",
            "Oil & Fluids",
            "Tires & Alignment"
          ]
        },
        {
          "name": "date",
          "label": "Publish date",
          "required": false,
          "hint": "Like 2026-12-31. The article goes live once it has a date, subheading, image and text.",
          "pattern": [
            "^(|\\d{4}-\\d{2}-\\d{2})$",
            "Use the format 2026-12-31"
          ]
        },
        {
          "name": "metaDescription",
          "label": "SEO description",
          "widget": "text",
          "required": false,
          "hint": "Leave empty to use the subheading."
        },
        {
          "name": "subheading",
          "label": "Subheading",
          "widget": "text",
          "required": false
        },
        {
          "name": "image",
          "label": "Image",
          "widget": "image",
          "required": false
        },
        {
          "name": "imageAlt",
          "label": "Image alt text",
          "required": false
        },
        {
          "name": "imagePosition",
          "label": "Image focus",
          "required": false,
          "hint": "Optional",
          "e.g. \"70% 50%\".": null
        },
        {
          "name": "related",
          "label": "Related articles",
          "widget": "relation",
          "collection": "articles",
          "value_field": "slug",
          "search_fields": [
            "title"
          ],
          "display_fields": [
            "title"
          ],
          "multiple": true,
          "required": false
        },
        {
          "name": "body",
          "label": "Article text",
          "widget": "markdown",
          "required": false,
          "buttons": [
            "bold",
            "link",
            "heading-two",
            "bulleted-list",
            "numbered-list"
          ],
          "editor_components": [],
          "hint": "Supported: paragraphs, ## headings, bulleted and numbered lists, **bold** and links. For a list item with a bold label, start it with **Label:**"
        }
      ]
    }
  ],
  "load_config_file": false
};
