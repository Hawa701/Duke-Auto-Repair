# Website admin and automatic deploys

The site is edited at **https://admin.dukeautorepair.com** and published by a
GitHub Action. Nobody needs to build or upload `out/` by hand any more.

```
Admin (or a merged pull request)
  → commit to main on GitHub
  → GitHub Action "Build and deploy": check content → build → check every page
  → upload to SiteGround: dukeautorepair.com (+ the admin itself)
```

A change is live about **5–10 minutes** after you click Save (build and upload, then SiteGround's page cache refreshes). If a check
fails, nothing is uploaded and the live site stays as it was; the reason is
shown in GitHub under **Actions**.

## What can be edited in the admin

| Admin section | What it changes | File in the repo |
| --- | --- | --- |
| Business details & coupons → Hours, phone & Google rating | Opening hours (every page, the top bar, Google's search listing), phone, email, labor rate, booking link, warranty wording, backup Google rating | `content/business.json` |
| Business details & coupons → Coupons | Coupons page, claim form and coupon email | `public/coupon-offers.json` |
| Service pages | Text, SEO title/description, hero photo, shop photos and alt text, sections, menu order. New service pages can be added. | `content/services/*.json` |
| Car Tips articles | Articles, including new ones (body in Markdown) | `content/articles/*.json` |
| Vehicles | The makes listed on the Vehicles page and in the menu, their models, and each make's page (text, SEO title/description, photo, sections). New makes can be added. | `content/vehicles/*.json` |
| Pages | Extra pages at any address under `/promotions/` or at the site root, e.g. `/promotions/inspection/`: headline, photo, intro, coupons with Claim buttons, sections and a button. Can be hidden from Google. | `content/pages/*.json` |
| Short links | Addresses that forward (301) to another page or site, e.g. `/promotions/aligment_coupon` → `/promotions/alignment_coupon/`. For flyers, ads and misspelled links. | `content/links/*.json` |

The sitemap (`/sitemap.xml`), `/robots.txt` and `/llms.txt` (a summary of the
shop and its pages for AI assistants) are rebuilt from this content on every
deploy, so new pages are listed automatically. Pages with "Hide from Google"
on stay out of the sitemap.

**One address per page.** The site's main address is
`https://dukeautorepair.com/` (no www). Every page has a canonical tag
pointing to its address with a trailing slash, and `www.`, `http://`,
missing slashes and `/index.html` all forward there with a 301 (rules in
`public/.htaccess`). After each deploy the workflow's "Check live addresses"
step tests this, and that crawlers like Googlebot aren't shown a CAPTCHA
(`scripts/check-live.sh`).

Everything else (page layouts, the home page) is still changed in code.

**Making a coupon landing page** (e.g. `/promotions/brake_coupon/`):
1. Add the coupon in Business details & coupons → Coupons, if it doesn't exist yet.
2. Pages → New Page: Where = Under /promotions/, Page address = `brake_coupon`,
   then headline, intro, photo, and the coupon's promo code under "Coupons on this page".
3. Save. The page is live in about 5 minutes.

Deleting a coupon that a page uses doesn't stop the site from publishing:
the coupon disappears from that page, and if it was the page's only coupon
the page shows "This offer has ended" with a link to the current coupons.
The GitHub Actions run shows a yellow note naming the page; edit or delete
the page in Pages.

**Photos:** uploads are resized to at most 1600px and saved as WebP
automatically, so they load as fast as the site's other photos. Every photo
needs alt text.

**Links in text:** service text and articles support `**bold**` and
`[link text](/page-address/)`.

**Don't rename a live page's address (slug).** Google and other pages link to
it. If one must change, add the old address under Short links so it forwards
to the new one.

---

## One-time setup

Steps 1–4 need the **repository owner (Hawa701)**, because only the owner or a
repo admin can add secrets.

### 1. Create the admin subdomain on SiteGround

1. Site Tools → **Domain → Subdomains** → create `admin.dukeautorepair.com`.
2. Site Tools → **Security → SSL Manager** → install a Let's Encrypt
   certificate for `admin.dukeautorepair.com`.

### 2. Give GitHub an SSH key for SiteGround

On any computer, create a key **without a passphrase** (GitHub can't type one):

```sh
ssh-keygen -t ed25519 -N "" -C "github-deploy" -f duke-deploy
```

This makes `duke-deploy` (private) and `duke-deploy.pub` (public).

1. Site Tools → **Devs → SSH Keys Manager → Import**: name it
   `github-deploy` and paste the contents of `duke-deploy.pub`.
2. In the key's menu, open **SSH Credentials** and note the **hostname**,
   **username** and **port** (usually 18765).

### 3. Find the two folder paths

Connect once with the key, then list your sites:

```sh
ssh -i duke-deploy -p 18765 USERNAME@HOSTNAME "ls ~/www"
```

The paths are usually:

- website: `www/dukeautorepair.com/public_html`
- admin: `www/admin.dukeautorepair.com/public_html`

(Paths are relative to the SiteGround home folder; check both exist.)

### 4. Add the repository secrets

GitHub → the repo → **Settings → Secrets and variables → Actions → New
repository secret**. Add:

| Secret | Value |
| --- | --- |
| `SG_SSH_HOST` | SSH hostname from step 2 |
| `SG_SSH_PORT` | SSH port, usually `18765` |
| `SG_SSH_USER` | SSH username from step 2 |
| `SG_SSH_KEY` | The whole contents of the private key file `duke-deploy` |
| `SG_SITE_PATH` | Website folder from step 3 |
| `SG_ADMIN_PATH` | Admin folder from step 3 |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | The Google Maps key from your local `.env.local` (for the live rating) |
| `NEXT_PUBLIC_GOOGLE_PLACE_ID` | Optional, also from `.env.local` |

Then delete the `duke-deploy` files from the computer (or keep them somewhere
safe). Anyone with that private key can change the website.

### 5. Run the first deploy

GitHub → **Actions → Build and deploy → Run workflow** (branch `main`). When
it's green, open https://dukeautorepair.com and
https://admin.dukeautorepair.com.

The first upload replaces everything in the website folder with the build,
like the manual process did (`.well-known` and `cgi-bin` are kept). Take a
SiteGround backup first if in doubt.

---

## Signing in to the admin

The admin signs in with a GitHub token. You need **write access** to
`Hawa701/Duke-Auto-Repair`.

1. Open https://admin.dukeautorepair.com and click **Sign In with Token**.
2. Create a token:
   - **Repo owner (Hawa701):** a *fine-grained* token for just this
     repository with **Contents: Read and write**.
   - **Collaborators:** fine-grained tokens can only reach repos you own, so
     create a *classic* token with the `repo` scope:
     https://github.com/settings/tokens/new?scopes=repo&description=Duke%20admin
     (this token can reach all your repos, so keep it private and give it an
     expiry date).
3. Paste the token into the admin. It's stored only in that browser.

Ignore the "Sign in with GitHub" button; it needs an extra login service that
isn't set up. (It can be added later with a GitHub OAuth app.)

## Checking a change went live

SiteGround keeps a cached copy of each page for up to **5 minutes** (set in
`public/.htaccess`), so a change can take a few minutes after the upload to
show. To see it immediately, flush the cache in Site Tools → Speed → Caching
→ Dynamic Cache.

### Is it live?

GitHub → **Actions**: the latest "Build and deploy" run shows ✓ when the site
is updated. A ✗ means nothing was uploaded; open the run and read the
**Build** step for the problem (for example "shop photo 2 needs alt text"),
fix it in the admin, and save again.

Every run also keeps the built site for 14 days: open the run → **Artifacts
→ site** to download it.

## Undoing a change

Every save is a commit. GitHub → the repo → **Commits** → open the commit →
**Revert** (or ask a developer). The revert deploys like any other change.

## For developers

- `npm run content` checks `content/` and writes `lib/generated/` (also run
  automatically before `npm run dev` and `npm run build`). `lib/generated/` is
  not committed.
- The admin's form fields are defined in `admin/config.js` (not `config.yml`:
  SiteGround refuses to serve `.yml` files); the matching
  checks are in `scripts/build-content.mjs`. Keep them in step.
- Code changes still go through pull requests. Each pull request is built and
  checked by the same Action, but only `main` is deployed.
