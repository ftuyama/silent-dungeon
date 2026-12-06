#!/usr/bin/env node
/**
 * Guarda o SEO multilíngue: cada página declara lang, canonical e hreflang
 * distintos, e o sitemap repete os mesmos pares.
 *
 * Usage: node scripts/check-seo-pages.mjs
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const BASE = 'https://ftuyama.github.io/silent-dungeon/';

const pages = [
  { file: 'index.html', lang: 'pt-BR', canonical: BASE },
  { file: 'pt/index.html', lang: 'pt-BR', canonical: `${BASE}pt/` },
  { file: 'en/index.html', lang: 'en', canonical: `${BASE}en/` },
];

const expectedAlternates = {
  'pt-BR': `${BASE}pt/`,
  en: `${BASE}en/`,
  'x-default': `${BASE}pt/`,
};

const sitemapLocs = [`${BASE}pt/`, `${BASE}en/`];

const failures = [];

function attr(tag, name) {
  const match = tag.match(new RegExp(`${name}="([^"]+)"`));
  return match ? match[1] : null;
}

function checkPage({ file, lang, canonical }) {
  const html = readFileSync(join(ROOT, file), 'utf8');

  const htmlTag = html.match(/<html\b[^>]*>/);
  const htmlLang = htmlTag ? attr(htmlTag[0], 'lang') : null;
  if (htmlLang !== lang) failures.push(`${file}: lang="${htmlLang}" (esperado "${lang}")`);

  const canonicalTag = html.match(/<link[^>]*rel="canonical"[^>]*>/);
  const canonicalHref = canonicalTag ? attr(canonicalTag[0], 'href') : null;
  if (canonicalHref !== canonical) {
    failures.push(`${file}: canonical="${canonicalHref}" (esperado "${canonical}")`);
  }

  for (const [hreflang, href] of Object.entries(expectedAlternates)) {
    const tag = html.match(
      new RegExp(`<link[^>]*rel="alternate"[^>]*hreflang="${hreflang}"[^>]*>`)
    );
    if (!tag) {
      failures.push(`${file}: falta hreflang="${hreflang}"`);
      continue;
    }
    const actual = attr(tag[0], 'href');
    if (actual !== href) failures.push(`${file}: hreflang="${hreflang}" aponta para "${actual}" (esperado "${href}")`);
  }
}

function checkSitemap() {
  const xml = readFileSync(join(ROOT, 'public/sitemap.xml'), 'utf8');
  const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  const locs = urls.map((block) => block.match(/<loc>([^<]+)<\/loc>/)?.[1]);
  for (const loc of sitemapLocs) {
    if (!locs.includes(loc)) failures.push(`sitemap.xml: falta <loc>${loc}</loc>`);
  }
  if (locs.includes(BASE)) {
    failures.push('sitemap.xml: a raiz é um redirecionador noindex e não deve estar no sitemap');
  }
  for (const block of urls) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    for (const [hreflang, href] of Object.entries(expectedAlternates)) {
      const tag = block.match(new RegExp(`hreflang="${hreflang}"[^>]*href="([^"]+)"`));
      if (!tag) failures.push(`sitemap.xml: ${loc} sem hreflang="${hreflang}"`);
      else if (tag[1] !== href) failures.push(`sitemap.xml: ${loc} hreflang="${hreflang}" -> "${tag[1]}" (esperado "${href}")`);
    }
  }
}

for (const page of pages) checkPage(page);
checkSitemap();

if (failures.length > 0) {
  for (const failure of failures) console.error(`SEO: ${failure}`);
  process.exit(1);
}

console.log('SEO OK: lang, canonical, hreflang e sitemap consistentes.');
