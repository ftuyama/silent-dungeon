import { isCampaignRegistered } from '../campaigns/registry.ts';
import type { Locale } from '../i18n/locale.ts';

const LOCALE_PATH: Record<Locale, string> = {
  'pt-BR': 'pt',
  'en-US': 'en',
};

export type AppView = 'game' | 'scenes-graph' | 'dev';

/** Tabs for `?view=dev`. */
export const DEV_TOOLS_TABS = [
  'scenes',
  'items',
  'music',
  'visual',
  'enemies',
  'dialogue-enemies',
  'ascii-web',
  'ascii',
  'ascii-bejamas',
  'ascii-browser',
] as const;
export type DevToolsTab = (typeof DEV_TOOLS_TABS)[number];

export type DevToolsAsciiSort = 'name-asc' | 'name-desc' | 'mtime-desc' | 'mtime-asc';

export type DevToolsSceneSort = DevToolsAsciiSort;

export type DevToolsLinkOptions = {
  sceneId?: string | null;
  sceneSort?: DevToolsSceneSort | null;
  asciiPath?: string | null;
  asciiSort?: DevToolsAsciiSort | null;
};

/** Lê o idioma da URL: caminho `/pt/` ou `/en/` tem prioridade; `?lang=` continua aceito. */
export function resolveLangFromLocation(): string | null {
  const pathMatch = window.location.pathname.match(/\/(pt|en)\/?$/);
  if (pathMatch) return pathMatch[1] === 'pt' ? 'pt-BR' : 'en-US';
  const q = new URLSearchParams(window.location.search).get('lang');
  return q && q.trim() ? q.trim() : null;
}

/** Atualiza o caminho para `/pt/` ou `/en/` sem recarregar nem perder o estado da partida. */
export function replaceLocalePath(locale: Locale): void {
  const u = new URL(window.location.href);
  const match = u.pathname.match(/\/(pt|en)\/?$/);
  if (!match) return;
  const nextPath = `${u.pathname.slice(0, match.index)}/${LOCALE_PATH[locale]}/`;
  if (nextPath === u.pathname) return;
  window.history.replaceState(null, '', `${nextPath}${u.search}${u.hash}`);
}

/** Reads `?campaign=<id>`; falls back to calvario if missing or unknown. */
export function resolveCampaignIdFromLocation(): string {
  const q = new URLSearchParams(window.location.search).get('campaign');
  if (q && isCampaignRegistered(q)) return q;
  return 'calvario';
}

/** `?view=scenes-graph` or `?view=graph` shows the full scene graph for the current campaign. */
export function resolveAppViewFromLocation(): AppView {
  const q = new URLSearchParams(window.location.search).get('view');
  if (q === 'dev' || q === 'devtools') return 'dev';
  if (q === 'scenes-graph' || q === 'graph') return 'scenes-graph';
  return 'game';
}

/** Href back to the main game, preserving `?campaign=`. */
export function buildGameHref(campaignId: string): string {
  const u = new URL(window.location.href);
  u.searchParams.delete('view');
  u.searchParams.delete('act');
  u.searchParams.delete('tab');
  u.searchParams.delete('scene');
  u.searchParams.delete('asciiPath');
  u.searchParams.delete('asciiSort');
  u.searchParams.delete('sceneSort');
  u.searchParams.set('campaign', campaignId);
  const qs = u.searchParams.toString();
  return qs ? `${u.pathname}?${qs}` : u.pathname;
}

/** `?tab=` for dev tools; default `scenes`. */
export function resolveDevToolsTabFromLocation(): DevToolsTab {
  const q = new URLSearchParams(window.location.search).get('tab');
  if (q && (DEV_TOOLS_TABS as readonly string[]).includes(q)) return q as DevToolsTab;
  return 'scenes';
}

/** Optional `?scene=<id>` when `tab=scenes` (navegador de cenas). */
export function resolveDevToolsSceneIdFromLocation(): string | null {
  const q = new URLSearchParams(window.location.search).get('scene');
  return q && q.trim() ? q.trim() : null;
}

/** Optional `?asciiPath=` quando `tab=ascii-browser` (caminho relativo a `ascii/scenes/`). */
export function resolveDevToolsAsciiPathFromLocation(): string | null {
  const q = new URLSearchParams(window.location.search).get('asciiPath');
  return q && q.trim() ? q.trim() : null;
}

/** `?asciiSort=` quando `tab=ascii-browser`. */
export function resolveDevToolsAsciiSortFromLocation(): DevToolsAsciiSort {
  const q = new URLSearchParams(window.location.search).get('asciiSort');
  if (q === 'name-desc' || q === 'mtime-desc' || q === 'mtime-asc' || q === 'name-asc') return q;
  return 'name-asc';
}

/** `?sceneSort=` quando `tab=scenes`. */
export function resolveDevToolsSceneSortFromLocation(): DevToolsSceneSort {
  const q = new URLSearchParams(window.location.search).get('sceneSort');
  if (q === 'name-desc' || q === 'mtime-desc' || q === 'mtime-asc' || q === 'name-asc') return q;
  return 'name-asc';
}

/** Opens dev tools (`?view=dev`). */
export function buildDevToolsHref(
  campaignId: string,
  tab?: DevToolsTab,
  options?: DevToolsLinkOptions
): string {
  const u = new URL(window.location.href);
  u.searchParams.set('view', 'dev');
  u.searchParams.set('campaign', campaignId);
  u.searchParams.delete('act');
  const t = tab ?? 'scenes';
  u.searchParams.set('tab', t);
  if (t === 'scenes') {
    if (options?.sceneId) u.searchParams.set('scene', options.sceneId);
    else u.searchParams.delete('scene');
    const sceneSort = options?.sceneSort ?? 'name-asc';
    if (sceneSort !== 'name-asc') u.searchParams.set('sceneSort', sceneSort);
    else u.searchParams.delete('sceneSort');
  } else {
    u.searchParams.delete('scene');
    u.searchParams.delete('sceneSort');
  }
  if (t === 'ascii-browser') {
    if (options?.asciiPath) u.searchParams.set('asciiPath', options.asciiPath);
    else u.searchParams.delete('asciiPath');
    const sort = options?.asciiSort ?? 'name-asc';
    if (sort !== 'name-asc') u.searchParams.set('asciiSort', sort);
    else u.searchParams.delete('asciiSort');
  } else {
    u.searchParams.delete('asciiPath');
    u.searchParams.delete('asciiSort');
  }
  const qs = u.searchParams.toString();
  return qs ? `${u.pathname}?${qs}` : u.pathname;
}

/** Opens the scenes graph (`?view=scenes-graph`), default todos os acts. */
export function buildScenesGraphHref(campaignId: string): string {
  const u = new URL(window.location.href);
  u.searchParams.set('view', 'scenes-graph');
  u.searchParams.set('campaign', campaignId);
  u.searchParams.delete('act');
  u.searchParams.delete('tab');
  u.searchParams.delete('scene');
  u.searchParams.delete('asciiPath');
  u.searchParams.delete('asciiSort');
  u.searchParams.delete('sceneSort');
  const qs = u.searchParams.toString();
  return qs ? `${u.pathname}?${qs}` : u.pathname;
}

/** `?act=act3` filtra um act; omitido ou `all` = todos (layout por região). */
export function resolveScenesGraphActFromLocation(availableActs: string[]): string | 'all' {
  const q = new URLSearchParams(window.location.search).get('act');
  if (!q || q === 'all') return 'all';
  return availableActs.includes(q) ? q : 'all';
}
