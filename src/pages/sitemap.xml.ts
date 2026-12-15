import type { APIRoute } from 'astro';
import { montarSitemap } from '../scripts/sitemap.ts';

export const GET: APIRoute = ({ site }) =>
  new Response(montarSitemap(String(site)), { headers: { 'content-type': 'application/xml; charset=utf-8' } });
