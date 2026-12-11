import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Search, X } from 'lucide-react';
import { CommunityMap, MapPoint } from '../components/CommunityMap';

// Данные: public/content/communities.ru.json (страны, регионы и проверенные сообщества).

type Platform = 'ig' | 'tg' | 'fb';
interface Link { p: Platform; h: string; url: string; followers: number | null; last: string | null; group?: boolean; closed?: boolean }
interface Region { name: string; city: string; lat: number; lon: number }
interface Country { cc: string; name: string; map: string; unit: string; regions: Region[] }
interface City { cc: string; name: string; region: string; lat: number; lon: number }
interface Community { id: string; name: string; cc: string; city: string; region: string; cat: string; priority: 1 | 2 | 3; links: Link[] }
interface Data { checked: string; categories: Record<string, string>; countries: Country[]; cities: City[]; items: Community[] }

const PLATFORM: Record<Platform, string> = { ig: 'Instagram', tg: 'Telegram', fb: 'Facebook' };
const PRIORITY: Record<number, string> = { 1: 'Книги и культура', 2: 'Клубы и семьи', 3: 'Афиши, чаты, медиа' };
const PAGE = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches ? 12 : 48;

const nf = new Intl.NumberFormat('ru-RU');
const pr = new Intl.PluralRules('ru-RU');
const plural = (n: number, one: string, few: string, many: string) => ({ one, few } as Record<string, string>)[pr.select(n)] || many;
const date = (iso: string) => iso.split('-').reverse().join('.');
const reach = (c: Community) => c.links.reduce((s, l) => s + (l.followers || 0), 0);

const selectClass = 'min-h-[44px] w-full appearance-none border border-primary bg-white pl-3 pr-9 text-[14px] disabled:opacity-40';

const Select: React.FC<{ label: string; value: string; onChange: (v: string) => void; disabled?: boolean; children: React.ReactNode }> = ({ label, value, onChange, disabled, children }) => (
  <label className="block">
    <span className="mb-1 block font-mono text-[12px] uppercase tracking-[0.18em] text-primary/55">{label}</span>
    <span className="relative block">
      <select className={selectClass} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>{children}</select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-primary/50" aria-hidden="true" />
    </span>
  </label>
);

const chip = (on: boolean) => `min-h-[40px] border px-3 text-[13px] font-semibold transition-colors ${on ? 'border-primary bg-primary text-white' : 'border-primary/25 bg-white text-primary/75 hover:border-primary hover:text-primary'}`;

export const CommunitiesPage: React.FC = () => {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(PAGE);
  const listRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`${import.meta.env.BASE_URL}content/communities.ru.json`, { signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(setData)
      .catch(e => { if (e.name !== 'AbortError') setFailed(true); });
    return () => ctrl.abort();
  }, []);

  const get = (k: string) => params.get(k) || '';
  const cc = get('country'), region = get('region'), city = get('city'), cat = get('cat'), net = get('net') as Platform | '', prio = get('prio'), sort = get('sort');
  const q = get('q');
  const query = useDeferredValue(q.trim().toLowerCase());

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true, preventScrollReset: true });
    setShown(PAGE);
  };

  const countryByCc = useMemo(() => Object.fromEntries((data?.countries || []).map(c => [c.cc, c])), [data]);

  // Всё, кроме географии: эти фильтры меняют и числа на карте, и указатель.
  const base = useMemo(() => (data?.items || []).filter(c => {
    if (cat && c.cat !== cat) return false;
    if (prio && String(c.priority) !== prio) return false;
    if (net && !c.links.some(l => l.p === net)) return false;
    if (query) {
      const hay = `${c.name} ${c.city} ${c.region} ${countryByCc[c.cc]?.name || ''} ${data?.categories[c.cat] || ''} ${c.links.map(l => l.h).join(' ')}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  }), [data, cat, prio, net, query, countryByCc]);

  const list = useMemo(() => base
    .filter(c => (!cc || c.cc === cc) && (!region || c.region === region) && (!city || c.city === city))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name, 'ru')
      : sort === 'reach' ? reach(b) - reach(a)
      : a.priority - b.priority || reach(b) - reach(a)),
  [base, cc, region, city, sort]);

  const counts = useMemo(() => {
    const country: Record<string, number> = {}, reg: Record<string, number> = {}, town: Record<string, number> = {};
    base.forEach(c => {
      country[c.cc] = (country[c.cc] || 0) + 1;
      if (c.region) reg[`${c.cc}|${c.region}`] = (reg[`${c.cc}|${c.region}`] || 0) + 1;
      if (c.city) town[`${c.cc}|${c.city}`] = (town[`${c.cc}|${c.city}`] || 0) + 1;
    });
    return { country, reg, town };
  }, [base]);

  const points: MapPoint[] = useMemo(() => {
    if (!data) return [];
    const withData = data.cities
      .filter(c => (!cc || c.cc === cc) && counts.town[`${c.cc}|${c.name}`])
      .map(c => ({ key: `${c.cc}|${c.name}`, label: c.name, lat: c.lat, lon: c.lon, count: counts.town[`${c.cc}|${c.name}`] }));
    if (!cc) return withData;
    // в выбранной стране видны и центры всех регионов, даже без найденных сообществ
    const known = new Set(withData.map(p => p.label));
    const empty = (countryByCc[cc]?.regions || []).filter(r => !known.has(r.city))
      .map(r => ({ key: `${cc}|${r.city}`, label: r.city, lat: r.lat, lon: r.lon, count: 0 }));
    return [...withData, ...empty];
  }, [data, cc, counts, countryByCc]);

  const toList = () => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (failed) return <div className="mx-auto max-w-xl px-6 pb-32 pt-40 text-center">Не удалось загрузить список сообществ. Обновите страницу.</div>;
  if (!data) return <div className="flex min-h-[70vh] items-center justify-center" role="status" aria-label="Загрузка"><span className="h-8 w-8 animate-spin rounded-full border-2 border-primary/15 border-t-accent" /></div>;

  const country = cc ? countryByCc[cc] : undefined;
  const cityOptions = data.cities.filter(c => c.cc === cc && (!region || c.region === region) && counts.town[`${cc}|${c.name}`]).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const countries = [...data.countries].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const regionTotal = data.countries.reduce((s, c) => s + c.regions.length, 0);
  const byNet = (p: Platform) => data.items.filter(c => c.links.some(l => l.p === p)).length;
  const dirty = [...params.keys()].some(k => k !== 'lang');
  const total = data.items.length;
  const covered = new Set(data.items.map(c => c.cc)).size;
  const stats: [number, string][] = [
    [total, plural(total, 'сообщество', 'сообщества', 'сообществ')],
    [covered, `${plural(covered, 'страна', 'страны', 'стран')} с находками`],
    [regionTotal, `${plural(regionTotal, 'регион', 'региона', 'регионов')} в указателе`],
    [byNet('ig'), 'в Instagram'], [byNet('tg'), 'в Telegram'], [byNet('fb'), 'в Facebook'],
  ];

  return (
    <div className="bg-[#F5F2EB] pt-[58px] text-primary md:pt-[76px]">
      <header className="border-b border-primary bg-primary px-5 py-12 text-white md:px-12 md:py-16">
        <p className="mb-4 font-sans text-[12px] font-bold uppercase tracking-[0.26em] text-accent">Евросоюз на русском</p>
        <h1 className="max-w-4xl text-balance font-serif text-5xl leading-[1] md:text-7xl">Карта русскоязычных сообществ</h1>
        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-white/75">
          Книжные, клубы по интересам, школы, театры, афиши и чаты в странах ЕС. Выберите страну на карте или найдите город и напишите сообществу в Instagram, Telegram или Facebook.
        </p>
        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 md:flex md:flex-wrap md:gap-x-10 md:gap-y-4">
          {stats.map(([n, label]) => (
            <div key={label}>
              <dt className="sr-only">{label}</dt>
              <dd><span className="block font-serif text-4xl leading-none text-accent md:inline">{nf.format(n)}</span> <span className="mt-1 block text-[13px] text-white/65 md:mt-0 md:inline" aria-hidden="true">{label}</span></dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="border-b border-primary bg-primary text-white" aria-label="Карта">
        <div className="relative mx-auto max-w-5xl px-2 pb-6 sm:px-6">
          {cc && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-4">
              <button className="min-h-[40px] border border-white/40 px-3 text-[13px] font-semibold hover:bg-white hover:text-primary" onClick={() => set({ country: '', region: '', city: '' })}>← Весь Евросоюз</button>
              <button className="min-h-[40px] border border-accent bg-accent px-3 text-[13px] font-bold text-primary" onClick={toList}>{country?.name}: показать список ({list.length})</button>
            </div>
          )}
          <CommunityMap
            counts={Object.fromEntries(data.countries.map(c => [c.map, counts.country[c.cc] || 0]))}
            names={Object.fromEntries(data.countries.map(c => [c.map, c.name]))}
            selected={country?.map || ''}
            points={points}
            activePoint={city ? `${cc}|${city}` : ''}
            onCountry={map => {
              const hit = data.countries.find(c => c.map === map);
              if (hit) set({ country: hit.cc === cc ? '' : hit.cc, region: '', city: '' });
            }}
            onPoint={key => {
              const [pcc, name] = key.split('|');
              const hit = data.cities.find(c => c.cc === pcc && c.name === name);
              if (hit && counts.town[key]) set({ country: pcc, region: '', city: name === city ? '' : name });
              else set({ country: pcc, region: '', city: '' });
            }}
          />
          <p className="px-3 text-[12px] text-white/55">Размер точки показывает число сообществ в городе. Заморские и дальние островные территории есть в указателе регионов.</p>
        </div>
      </section>

      <section className="border-b border-primary px-5 py-6 md:px-12" aria-label="Фильтры">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block lg:col-span-2">
            <span className="mb-1 block font-mono text-[12px] uppercase tracking-[0.18em] text-primary/55">Поиск</span>
            <span className="relative block">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary/50" aria-hidden="true" />
              <input type="search" value={q} onChange={e => set({ q: e.target.value })} placeholder="Город, название, @аккаунт" className="min-h-[44px] w-full border border-primary bg-white pl-9 pr-3 text-[16px] sm:text-[14px]" />
            </span>
          </label>
          <Select label="Страна" value={cc} onChange={v => set({ country: v, region: '', city: '' })}>
            <option value="">Все 27 стран</option>
            {countries.map(c => <option key={c.cc} value={c.cc}>{c.name} ({counts.country[c.cc] || 0})</option>)}
          </Select>
          <Select label="Регион" value={region} disabled={!country} onChange={v => set({ region: v, city: '' })}>
            <option value="">{country ? 'Все регионы' : 'Сначала страна'}</option>
            {country?.regions.map(r => <option key={r.name} value={r.name}>{r.name} ({counts.reg[`${cc}|${r.name}`] || 0})</option>)}
          </Select>
          <Select label="Город" value={city} disabled={!country} onChange={v => set({ city: v })}>
            <option value="">{country ? 'Все города' : 'Сначала страна'}</option>
            {cityOptions.map(c => <option key={c.name} value={c.name}>{c.name} ({counts.town[`${cc}|${c.name}`]})</option>)}
          </Select>
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Приоритет для сотрудничества">
          <button className={chip(!prio)} aria-pressed={!prio} onClick={() => set({ prio: '' })}>Все группы</button>
          {Object.entries(PRIORITY).map(([k, v]) => <button key={k} className={chip(prio === k)} aria-pressed={prio === k} onClick={() => set({ prio: prio === k ? '' : k, cat: '' })}>{v}</button>)}
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-64">
            <Select label="Тема" value={cat} onChange={v => set({ cat: v, prio: '' })}>
              <option value="">Все темы</option>
              {Object.entries(data.categories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Соцсеть">
            {(['ig', 'tg', 'fb'] as Platform[]).map(p => <button key={p} className={chip(net === p)} aria-pressed={net === p} onClick={() => set({ net: net === p ? '' : p })}>{PLATFORM[p]}</button>)}
          </div>
          {dirty && <button className="inline-flex min-h-[40px] items-center gap-1 text-[13px] font-semibold underline underline-offset-4" onClick={() => { setParams({}, { replace: true, preventScrollReset: true }); setShown(PAGE); }}><X size={14} aria-hidden="true" /> Сбросить</button>}
        </div>
      </section>

      <section ref={listRef} className="px-5 py-8 md:px-12" aria-label="Список сообществ">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-3xl md:text-4xl" aria-live="polite">
            {[country?.name || 'Евросоюз', region, city !== region ? city : ''].filter(Boolean).join(' · ')}: {list.length}
          </h2>
          <div className="w-full sm:w-56">
            <Select label="Порядок" value={sort} onChange={v => set({ sort: v })}>
              <option value="">Сначала книги и культура</option>
              <option value="reach">По числу подписчиков</option>
              <option value="name">По названию</option>
            </Select>
          </div>
        </div>
        {list.length === 0 ? (
          <p className="border border-dashed border-primary/30 bg-white p-8 text-[15px] text-primary/70">
            По этим условиям проверенных сообществ пока нет. Уберите часть фильтров или посмотрите всю страну.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-px border border-primary/20 bg-primary/20 md:grid-cols-2 xl:grid-cols-3">
            {list.slice(0, shown).map(c => (
              <li key={c.id} className="flex min-w-0 flex-col bg-white p-5">
                <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-primary/55">
                  {[countryByCc[c.cc]?.name, c.city || 'вся страна'].join(' · ')}
                </p>
                <h3 className="mt-2 break-words font-serif text-[1.45rem] leading-tight">{c.name}</h3>
                <p className="mt-1 text-[13px] text-accent-hover">{data.categories[c.cat]}</p>
                <ul className="mt-auto pt-4">
                  {c.links.map(l => (
                    <li key={l.p + l.h} className="border-t border-primary/10">
                      <a href={l.url} target="_blank" rel="noopener noreferrer" className="group flex min-h-[44px] items-center gap-3 py-1.5">
                        <span className="w-[74px] shrink-0 text-[12px] font-bold">{PLATFORM[l.p]}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] group-hover:underline">{l.h.startsWith('groups/') ? l.h.replace('groups/', 'группа ') : `@${l.h}`}</span>
                          <span className="block text-[12px] text-primary/50">
                            {[l.followers != null ? `${nf.format(l.followers)} ${l.group ? plural(l.followers, 'участник', 'участника', 'участников') : plural(l.followers, 'подписчик', 'подписчика', 'подписчиков')}` : '', l.closed ? 'закрытая группа' : '', l.last ? `пост ${date(l.last)}` : ''].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <ArrowUpRight size={15} className="shrink-0 text-primary/40 group-hover:text-primary" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
        {list.length > shown && (
          <button className="mt-6 min-h-[48px] w-full border border-primary bg-white text-[13px] font-bold uppercase tracking-[0.18em] hover:bg-primary hover:text-white" onClick={() => setShown(s => s + PAGE)}>
            Показать ещё ({list.length - shown})
          </button>
        )}
      </section>

      <section className="border-t border-primary bg-white px-5 py-10 md:px-12" aria-labelledby="communities-index">
        <h2 id="communities-index" className="font-serif text-3xl md:text-4xl">Указатель: страны, регионы, города</h2>
        <p className="mt-2 max-w-2xl text-[14px] text-primary/65">Все 27 государств Евросоюза и их регионы с главным городом. Число справа показывает, сколько сообществ найдено с привязкой к этому региону.</p>
        <div className="mt-6 grid grid-cols-1 items-start gap-x-8 md:grid-cols-2 xl:grid-cols-3">
          {countries.map(c => (
            <details key={c.cc} className="border-t border-primary/15">
              <summary className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3">
                <span className="font-serif text-xl">{c.name}</span>
                <span className="font-mono text-[12px] text-primary/60">{counts.country[c.cc] || 0}</span>
              </summary>
              <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.16em] text-primary/45">{c.unit}: {c.regions.length}</p>
              <ul className="mb-4">
                {c.regions.map(r => {
                  const n = counts.reg[`${c.cc}|${r.name}`] || 0;
                  const towns = data.cities.filter(t => t.cc === c.cc && t.region === r.name && counts.town[`${c.cc}|${t.name}`]);
                  return (
                    <li key={r.name} className="border-t border-primary/5 py-1.5 text-[13px]">
                      <button disabled={!n} className="flex w-full items-baseline justify-between gap-3 text-left enabled:hover:underline disabled:text-primary/45" onClick={() => { set({ country: c.cc, region: r.name, city: '' }); toList(); }}>
                        <span>{r.name}{r.city !== r.name && <span className="text-primary/45"> · {r.city}</span>}</span>
                        <span className="font-mono text-[12px]">{n || '—'}</span>
                      </button>
                      {towns.length > 0 && (
                        <span className="mt-0.5 flex flex-wrap gap-x-3 pl-3">
                          {towns.map(t => (
                            <button key={t.name} className="min-h-[28px] text-[12px] text-primary/70 underline underline-offset-2 hover:text-primary" onClick={() => { set({ country: c.cc, region: '', city: t.name }); toList(); }}>
                              {t.name} {counts.town[`${c.cc}|${t.name}`]}
                            </button>
                          ))}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <button className="mb-4 min-h-[40px] text-[13px] font-semibold underline underline-offset-4" onClick={() => { set({ country: c.cc, region: '', city: '' }); toList(); }}>Все сообщества: {c.name}</button>
            </details>
          ))}
        </div>
      </section>

      <section className="border-t border-primary bg-secondary px-5 py-12 text-white md:px-12">
        <h2 className="font-serif text-3xl md:text-5xl">Сотрудничество с AM Publishing</h2>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/75">
          Ваше сообщество читает, встречается и хочет делать что-то вместе с нами? Или вы нашли неточность и хотите изменить или убрать свою страницу из списка? Напишите нам.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {[['Telegram', 'https://t.me/ampublishingberlin'], ['Instagram', 'https://www.instagram.com/am.publishing/'], ['Почта', 'mailto:am.hybridpublishing@gmail.com']].map(([label, href]) => (
            <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center gap-2 border border-accent px-5 text-[13px] font-bold uppercase tracking-[0.16em] text-accent hover:bg-accent hover:text-primary">
              {label} <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          ))}
        </div>
        <p className="mt-6 max-w-2xl text-[12px] leading-relaxed text-white/50">
          Данные взяты из открытых страниц сообществ, проверены {date(data.checked)}. Подписчики и даты меняются. Присутствие в списке не означает партнёрства с AM Publishing.
        </p>
      </section>
    </div>
  );
};
