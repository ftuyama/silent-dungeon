import { afterEach, describe, expect, it, vi } from 'vitest';
import { replaceLocalePath, resolveLangFromLocation } from '../../src/ui/campaignUrl.ts';

function stubLocation(pathname: string, search = '', hash = '') {
  const replaceState = vi.fn();
  const href = `https://ftuyama.github.io${pathname}${search}${hash}`;
  vi.stubGlobal('window', {
    location: { pathname, search, hash, href },
    history: { replaceState },
  });
  return { replaceState, href };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('localized URL paths', () => {
  it('reads the locale from /pt/ and /en/', () => {
    stubLocation('/silent-dungeon/pt/');
    expect(resolveLangFromLocation()).toBe('pt-BR');

    stubLocation('/silent-dungeon/en/');
    expect(resolveLangFromLocation()).toBe('en-US');
  });

  it('falls back to ?lang= when the path has no locale', () => {
    stubLocation('/silent-dungeon/', '?lang=en');
    expect(resolveLangFromLocation()).toBe('en');
  });

  it('switches /pt/ to /en/ without reloading and keeps query/hash', () => {
    const { replaceState } = stubLocation('/silent-dungeon/pt/', '?campaign=calvario', '#top');
    replaceLocalePath('en-US');
    expect(replaceState).toHaveBeenCalledWith(
      null,
      '',
      '/silent-dungeon/en/?campaign=calvario#top'
    );
  });
});
