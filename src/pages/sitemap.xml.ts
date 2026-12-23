import type { APIRoute } from "astro";
import { ownPages, PAGE_SLUGS } from "@/lib/pages";
import { sitemapXml } from "@/lib/seo";

export const GET: APIRoute = ({ site }) =>
  new Response(sitemapXml(["/", ...ownPages.map((key) => `/${PAGE_SLUGS[key]}`)], site));
