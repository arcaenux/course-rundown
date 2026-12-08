/**
 * The site's absolute URL, used for metadataBase, robots.txt and the sitemap.
 *
 * Link previews (WhatsApp, X, Facebook, Slack…) need an absolute og:image URL,
 * so a localhost fallback in production would break every shared link. On
 * Vercel we fall back to the project's production domain (or the deployment's
 * own URL on preview builds) when NEXT_PUBLIC_SITE_URL isn't set.
 */
export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
