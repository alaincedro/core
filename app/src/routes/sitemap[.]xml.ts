import { createFileRoute } from '@tanstack/react-router'
import { publicSitemapEntries } from '@/components/marketing-navigation'
import { db } from '@/lib/accounts.server'
import { resolveCustomDomainPage } from '@/lib/pages-domains.server'

type PageSitemapRow = { slug:string; lastmod:string | null }
const xmlEscape = (value:string) => value.replace(/[<>&'"]/g, character => {
  switch (character) {
    case '<': return '&lt;'
    case '>': return '&gt;'
    case '&': return '&amp;'
    case '"': return '&quot;'
    case "'": return '&apos;'
    default: return character
  }
})
const sitemapResponse = (urls:string[]) => new Response([
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls,
  '</urlset>',
].join('\n'), {
  headers: {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
  },
})

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const requestUrl = new URL(request.url)
        const hostname = requestUrl.hostname.toLowerCase()
        const origin = hostname === 'core.crt.rw' ? 'https://core.crt.rw' : requestUrl.origin
        const today = new Date().toISOString().split('T')[0]

        if (hostname !== 'core.crt.rw') {
          const customPage = await resolveCustomDomainPage(hostname)
          const canonicalUrl = customPage && 'canonicalUrl' in customPage ? customPage.canonicalUrl : null
          if (!canonicalUrl) return sitemapResponse([])
          return sitemapResponse([[
            '  <url>',
            `    <loc>${xmlEscape(canonicalUrl)}</loc>`,
            `    <lastmod>${today}</lastmod>`,
            '    <changefreq>weekly</changefreq>',
            '    <priority>1.0</priority>',
            '  </url>',
          ].join('\n')])
        }

        let pageEntries:PageSitemapRow[] = []
        try {
          const result = await db().prepare(
            "SELECT p.slug,COALESCE(s.published_at,p.published_at,p.updated_at) AS lastmod FROM pages p LEFT JOIN page_publications s ON s.page_id=p.id AND s.is_current=1 AND s.page_version=p.version WHERE p.status='published' AND ((p.page_type='store' AND EXISTS (SELECT 1 FROM page_routes r WHERE r.page_id=p.id AND r.is_home=1 AND r.is_published=1)) OR (p.page_type!='store' AND s.id IS NOT NULL)) ORDER BY p.updated_at DESC LIMIT 5000",
          ).all<PageSitemapRow>()
          pageEntries = result.results || []
        } catch { pageEntries = [] }
        const staticUrls = publicSitemapEntries.map(({ href, changefreq, priority }) => [
          '  <url>',
          `    <loc>${xmlEscape(origin+href)}</loc>`,
          `    <lastmod>${today}</lastmod>`,
          `    <changefreq>${changefreq}</changefreq>`,
          `    <priority>${priority}</priority>`,
          '  </url>',
        ].join('\n'))
        const pageUrls = pageEntries.map(page => {
          const lastmod = page.lastmod && /^\d{4}-\d{2}-\d{2}/.test(page.lastmod) ? page.lastmod.slice(0,10) : today
          return [
            '  <url>',
            `    <loc>${xmlEscape(origin+'/'+page.slug)}</loc>`,
            `    <lastmod>${lastmod}</lastmod>`,
            '    <changefreq>weekly</changefreq>',
            '    <priority>0.7</priority>',
            '  </url>',
          ].join('\n')
        })
        return sitemapResponse([...staticUrls,...pageUrls])
      },
    },
  },
})
