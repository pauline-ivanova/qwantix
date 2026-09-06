/**
 * Utility functions for generating sitemap URLs
 */

import { i18n } from '@/i18n.config';
import { getAllServiceSlugs } from '@/lib/services';
import { getAllPosts } from '@/lib/posts';
import { getAllAuthors } from '@/lib/authors';
import fs from 'fs';
import path from 'path';

// Use the primary production domain for all sitemap URLs
const baseUrl = 'https://www.qwantix.agency';

// Fixed date for most sitemap entries (site-wide baseline)
const FIXED_DATE = new Date('2025-12-21T12:00:00Z');

// Legal pages updated 2026-09-06 (email_off / AI robots consistency) — fresh lastmod
// so crawlers get a change signal (Ahrefs: "Changed pages not submitted").
const LEGAL_LASTMOD = new Date('2026-09-06T23:00:00Z');

/**
 * Maps language codes to regional variants for hreflang
 * This helps with regional SEO targeting (Spain, Germany, UK)
 */
const languageToRegional: Record<string, string> = {
  en: 'en-GB', // UK English for regional targeting
  de: 'de-DE', // Germany
  es: 'es-ES', // Spain
  ru: 'ru-RU', // Russia
};

/**
 * Escape XML special characters
 */
function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, function (c) {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

/**
 * Helper to add regional hreflang variants to alternates
 */
function addRegionalAlternates(alternates: Record<string, string>): Record<string, string> {
  const result = { ...alternates };
  
  // Add regional variants for each language
  Object.entries(alternates).forEach(([lang, url]) => {
    const regional = languageToRegional[lang];
    if (regional) {
      result[regional] = url;
    }
  });
  
  return result;
}

export interface SitemapUrl {
  url: string;
  lastModified?: Date | string;
  changeFrequency?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
  alternates?: {
    languages: Record<string, string>;
  };
}

/**
 * Generate URLs for main pages (home pages for each language)
 */
export function getMainPageUrls(): SitemapUrl[] {
  const urls: SitemapUrl[] = [];

  i18n.locales.forEach((lang) => {
    // Home page alternates (root per language)
    const homeAlternates: Record<string, string> = {};
    i18n.locales.forEach((altLang) => {
      homeAlternates[altLang] = `${baseUrl}/${altLang}`;
    });
    const homeAlternatesWithRegional = addRegionalAlternates(homeAlternates);

    // About page alternates (about per language)
    const aboutAlternates: Record<string, string> = {};
    i18n.locales.forEach((altLang) => {
      aboutAlternates[altLang] = `${baseUrl}/${altLang}/about`;
    });
    const aboutAlternatesWithRegional = addRegionalAlternates(aboutAlternates);

    // Blog listing alternates (blog per language)
    const blogAlternates: Record<string, string> = {};
    i18n.locales.forEach((altLang) => {
      blogAlternates[altLang] = `${baseUrl}/${altLang}/blog`;
    });
    const blogAlternatesWithRegional = addRegionalAlternates(blogAlternates);

    // Case studies listing alternates (case-studies per language)
    const caseStudiesAlternates: Record<string, string> = {};
    i18n.locales.forEach((altLang) => {
      caseStudiesAlternates[altLang] = `${baseUrl}/${altLang}/case-studies`;
    });
    const caseStudiesAlternatesWithRegional = addRegionalAlternates(caseStudiesAlternates);

    // Home page
    urls.push({
      url: `${baseUrl}/${lang}`,
      lastModified: FIXED_DATE,
      changeFrequency: 'daily',
      priority: 1.0,
      alternates: {
        languages: homeAlternatesWithRegional,
      },
    });

    // About page
    urls.push({
      url: `${baseUrl}/${lang}/about`,
      lastModified: FIXED_DATE,
      changeFrequency: 'monthly',
      priority: 0.7,
      alternates: {
        languages: aboutAlternatesWithRegional,
      },
    });

    // Blog listing page
    urls.push({
      url: `${baseUrl}/${lang}/blog`,
      lastModified: FIXED_DATE,
      changeFrequency: 'weekly',
      priority: 0.7,
      alternates: {
        languages: blogAlternatesWithRegional,
      },
    });

    // Case studies listing page
    urls.push({
      url: `${baseUrl}/${lang}/case-studies`,
      lastModified: FIXED_DATE,
      changeFrequency: 'weekly',
      priority: 0.7,
      alternates: {
        languages: caseStudiesAlternatesWithRegional,
      },
    });
  });

  return urls;
}

/**
 * Generate URLs for author pages
 */
export function getAuthorUrls(): SitemapUrl[] {
  const urls: SitemapUrl[] = [];
  const authors = getAllAuthors();

  if (!authors.length) return urls;

  i18n.locales.forEach((lang) => {
    authors.forEach((author) => {
      const alternates: Record<string, string> = {};

      // For now author slugs are shared across languages
      i18n.locales.forEach((altLang) => {
        alternates[altLang] = `${baseUrl}/${altLang}/author/${author.slug}`;
      });

      const alternatesWithRegional = addRegionalAlternates(alternates);

      urls.push({
        url: `${baseUrl}/${lang}/author/${author.slug}`,
        lastModified: FIXED_DATE,
        changeFrequency: 'monthly',
        priority: 0.5,
        alternates: {
          languages: alternatesWithRegional,
        },
      });
    });
  });

  return urls;
}

/**
 * Generate URLs for all service pages
 */
export function getServiceUrls(): SitemapUrl[] {
  const urls: SitemapUrl[] = [];
  const paths = getAllServiceSlugs();

  // Group by slug to get all languages for each service
  const servicesBySlug = new Map<string, { lang: string; slug: string }[]>();
  
  paths.forEach(({ params }) => {
    const { slug } = params;
    if (!servicesBySlug.has(slug)) {
      servicesBySlug.set(slug, []);
    }
    servicesBySlug.get(slug)!.push(params);
  });

  servicesBySlug.forEach((langs, slug) => {
    // Generate URLs for all supported locales – even if content
    // falls back to English in some languages, the routes exist
    // and are indexable.
    i18n.locales.forEach((lang) => {
      const alternates: Record<string, string> = {};
      i18n.locales.forEach((altLang) => {
        alternates[altLang] = `${baseUrl}/${altLang}/services/${slug}`;
      });

      // Add regional variants for better regional SEO
      const alternatesWithRegional = addRegionalAlternates(alternates);

      urls.push({
        url: `${baseUrl}/${lang}/services/${slug}`,
        lastModified: FIXED_DATE,
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: {
          languages: alternatesWithRegional,
        },
      });
    });
  });

  return urls;
}

/**
 * Generate URLs for all blog posts
 */
export function getBlogUrls(): SitemapUrl[] {
  const urls: SitemapUrl[] = [];

  // Get all blog posts by language
  const postsBySlug = new Map<string, { lang: string; slug: string }[]>();

  i18n.locales.forEach((lang) => {
    const posts = getAllPosts(lang);
    posts.forEach((post) => {
      const slug = post.slug;
      if (!postsBySlug.has(slug)) {
        postsBySlug.set(slug, []);
      }
      postsBySlug.get(slug)!.push({ lang, slug });
    });
  });

  postsBySlug.forEach((langs, slug) => {
    langs.forEach(({ lang }) => {
      const alternates: Record<string, string> = {};
      langs.forEach(({ lang: altLang }) => {
        alternates[altLang] = `${baseUrl}/${altLang}/blog/${slug}`;
      });

      // Add regional variants for better regional SEO
      const alternatesWithRegional = addRegionalAlternates(alternates);

      urls.push({
        url: `${baseUrl}/${lang}/blog/${slug}`,
        lastModified: FIXED_DATE,
        changeFrequency: 'monthly',
        priority: 0.6,
        alternates: {
          languages: alternatesWithRegional,
        },
      });
    });
  });

  return urls;
}

/**
 * Generate URLs for legal pages (privacy, cookies)
 */
export function getLegalUrls(): SitemapUrl[] {
  const urls: SitemapUrl[] = [];
  const legalPages = ['privacy', 'cookies', 'impressum', 'terms', 'ai-policy', 'accessibility'];

  legalPages.forEach((page) => {
    const alternates: Record<string, string> = {};
    i18n.locales.forEach((lang) => {
      alternates[lang] = `${baseUrl}/${lang}/${page}`;
    });

    // Add regional variants for better regional SEO
    const alternatesWithRegional = addRegionalAlternates(alternates);

    i18n.locales.forEach((lang) => {
      urls.push({
        url: `${baseUrl}/${lang}/${page}`,
        lastModified: LEGAL_LASTMOD,
        changeFrequency: 'monthly',
        priority: 0.3,
        alternates: {
          languages: alternatesWithRegional,
        },
      });
    });
  });

  return urls;
}

/**
 * Format date for XML sitemap
 */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return FIXED_DATE.toISOString();
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toISOString();
}

/**
 * Generate XML sitemap content
 */
export function generateSitemapXml(urls: SitemapUrl[]): string {
  const urlEntries = urls.map((url) => {
    const lastmod = url.lastModified ? `    <lastmod>${formatDate(url.lastModified)}</lastmod>` : '';
    const changefreq = url.changeFrequency ? `    <changefreq>${url.changeFrequency}</changefreq>` : '';
    const priority = url.priority !== undefined ? `    <priority>${url.priority}</priority>` : '';
    
    let alternatesXml = '';
    if (url.alternates?.languages) {
      const hreflangEntries = Object.entries(url.alternates.languages)
        .map(([lang, href]) => `      <xhtml:link rel="alternate" hreflang="${escapeXml(lang)}" href="${escapeXml(href)}" />`)
        .join('\n');
      if (hreflangEntries) {
        alternatesXml = `\n${hreflangEntries}`;
      }
    }

    return `  <url>
    <loc>${escapeXml(url.url)}</loc>${lastmod ? '\n' + lastmod : ''}${changefreq ? '\n' + changefreq : ''}${priority ? '\n' + priority : ''}${alternatesXml}
  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlEntries.join('\n')}
</urlset>`.trim();
}

/**
 * Generate sitemap index XML
 */
export function generateSitemapIndex(sitemaps: Array<{ loc: string; lastmod?: Date | string }>): string {
  const sitemapEntries = sitemaps.map((sitemap) => {
    const lastmod = `    <lastmod>${formatDate(FIXED_DATE)}</lastmod>`;
    return `  <sitemap>
    <loc>${escapeXml(sitemap.loc)}</loc>${lastmod ? '\n' + lastmod : ''}
  </sitemap>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries.join('\n')}
</sitemapindex>`.trim();
}
