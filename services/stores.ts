import { useEffect, useState } from 'react';

// «Где купить»: книжные магазины по странам. Данные лежат в
// public/content/stores.json, правятся в админке (раздел «Где купить»).
// Название страны берётся из кода (Intl) на языке сайта; своё имя можно задать.

export type Store = {
  id: string;
  name: string;
  url: string;
  logo?: string;
  city?: string;
  hidden?: boolean;
  /** id наших книг, которые есть в этом магазине: их обложки показываются в карточке */
  books?: string[];
};

export type StoreCountry = {
  code: string;
  name?: string;
  stores: Store[];
};

export type StoresFile = { countries: StoreCountry[] };

export const STORES_PATH = '/where-to-buy';
const FILE = `${import.meta.env.BASE_URL}content/stores.json`;

export const normalizeStores = (data: unknown): StoresFile => {
  const raw = data && typeof data === 'object' && Array.isArray((data as StoresFile).countries) ? (data as StoresFile).countries : [];
  return {
    countries: raw
      .filter(c => c && typeof c.code === 'string')
      .map(c => ({
        code: c.code.toUpperCase(),
        ...(c.name ? { name: String(c.name) } : {}),
        stores: Array.isArray(c.stores) ? c.stores.filter(s => s && s.name && s.url) : [],
      })),
  };
};

/** Только то, что видно посетителю: магазины без «скрыт», страны с магазинами. */
export const visibleCountries = (file: StoresFile | null): StoreCountry[] =>
  (file?.countries || [])
    .map(c => ({ ...c, stores: c.stores.filter(s => !s.hidden) }))
    .filter(c => c.stores.length);

let pending: Promise<StoresFile> | null = null;

export const loadStores = (fresh = false): Promise<StoresFile> => {
  if (!pending || fresh) {
    pending = fetch(fresh ? `${FILE}?t=${Date.now()}` : FILE, fresh ? { cache: 'no-store' } : undefined)
      .then(res => (res.ok ? res.json() : null))
      .then(normalizeStores)
      .catch(() => ({ countries: [] }));
  }
  return pending;
};

export const useStores = (): StoresFile | null => {
  const [data, setData] = useState<StoresFile | null>(null);
  useEffect(() => {
    let off = false;
    loadStores().then(d => { if (!off) setData(d); });
    return () => { off = true; };
  }, []);
  return data;
};

/** Есть ли что показать: пока магазинов нет, пункт меню не выводится. */
export const useHasStores = (): boolean => {
  const data = useStores();
  return visibleCountries(data).length > 0;
};

const displayNames = new Map<string, Intl.DisplayNames | null>();

export const countryName = (code: string, lang: string): string => {
  if (!displayNames.has(lang)) {
    try { displayNames.set(lang, new Intl.DisplayNames([lang], { type: 'region', fallback: 'none' })); } catch { displayNames.set(lang, null); }
  }
  return displayNames.get(lang)?.of(code) || code;
};

export const countryLabel = (country: StoreCountry, lang: string) => country.name?.trim() || countryName(country.code, lang);

// Европа сверху списка в админке, остальной мир – ниже.
export const EUROPE = ['DE', 'PL', 'AT', 'CH', 'CZ', 'SK', 'LT', 'LV', 'EE', 'FI', 'SE', 'NO', 'DK', 'NL', 'BE', 'LU', 'FR', 'ES', 'PT', 'IT', 'GR', 'CY', 'MT', 'IE', 'GB', 'HU', 'RO', 'BG', 'HR', 'SI', 'RS', 'ME', 'BA', 'MK', 'AL', 'MD', 'UA', 'GE', 'AM', 'IS', 'LI', 'MC', 'EU'];

let allCodes: string[] | null = null;
export const allCountryCodes = (): string[] => {
  if (allCodes) return allCodes;
  const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
  const out: string[] = [];
  const A = 65;
  for (let i = 0; i < 26; i++) {
    for (let j = 0; j < 26; j++) {
      const code = String.fromCharCode(A + i, A + j);
      // XA/XB, QO, ZZ, UN, EZ – служебные области, а не страны.
      if (/^(X.|Q.|ZZ|UN|EZ|AA)$/.test(code)) continue;
      if (names.of(code)) out.push(code);
    }
  }
  allCodes = out;
  return out;
};
