import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { contentStore } from '../services/contentStore';
import { useApp } from '../AppContext';
import type { Book } from '../types';
import {
  allCountryCodes, countryName, EUROPE, loadStores, normalizeStores, Store, StoreCountry, StoresFile, STORES_PATH,
} from '../services/stores';

// Админка → «Где купить»: страны и магазины в них (логотип, ссылка, город, наши книги в магазине).
// Сохранение пишет public/content/stores.json в репозиторий; сайт обновится после выкладки.

type Props = { onToast: (message: string, kind?: 'success' | 'error') => void };

const input = 'w-full border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary';
const iconBtn = 'inline-flex h-9 w-9 items-center justify-center border border-gray-300 hover:bg-gray-50 disabled:opacity-30';
const URL_OK = /^https?:\/\/[^\s]+\.[^\s]+$/i;

const move = <T,>(list: T[], i: number, d: number): T[] => {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

const readAsDataUrl = (file: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result));
  r.onerror = () => rej(new Error('Не удалось прочитать файл'));
  r.readAsDataURL(file);
});

/** Логотип ужимается до 600×400 (прозрачность сохраняется), SVG идёт как есть. */
const prepareLogo = async (file: File): Promise<{ dataUrl: string; ext: string }> => {
  if (file.type === 'image/svg+xml') return { dataUrl: await readAsDataUrl(file), ext: 'svg' };
  if (!file.type.startsWith('image/')) throw new Error('Нужна картинка: PNG, JPG, WebP или SVG');
  const src = await readAsDataUrl(file);
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const el = new Image();
    el.onload = () => res(el);
    el.onerror = () => rej(new Error('Картинка не открывается'));
    el.src = src;
  });
  const k = Math.min(1, 600 / img.naturalWidth, 400 / img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const webp = canvas.toDataURL('image/webp', 0.9);
  return webp.startsWith('data:image/webp') ? { dataUrl: webp, ext: 'webp' } : { dataUrl: canvas.toDataURL('image/png'), ext: 'png' };
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'store';

const checkAll = (data: StoresFile): string[] => {
  const errors: string[] = [];
  data.countries.forEach(c => {
    const where = countryName(c.code, 'ru');
    c.stores.forEach((s, i) => {
      const n = `${where}, магазин ${i + 1}`;
      if (!s.name.trim()) errors.push(`${n}: нет названия`);
      if (!URL_OK.test(s.url.trim())) errors.push(`${n}: ссылка должна начинаться с https://`);
    });
  });
  return errors;
};

const StoreRow: React.FC<{
  store: Store;
  index: number;
  total: number;
  onChange: (patch: Partial<Store>) => void;
  onMove: (d: number) => void;
  onRemove: () => void;
  onToast: Props['onToast'];
  books: Book[];
}> = ({ store, index, total, onChange, onMove, onRemove, onToast, books }) => {
  const picked = new Set(store.books ?? []);
  const toggleBook = (id: string, on: boolean) => {
    const next = books.map(b => b.id).filter(x => (x === id ? on : picked.has(x)));
    onChange({ books: next });
  };
  const [uploading, setUploading] = useState(false);
  const fileId = `logo-${store.id}`;

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const { dataUrl, ext } = await prepareLogo(file);
      const url = await contentStore.uploadImage(`store-${slug(store.name || store.id)}-${Date.now()}.${ext}`, dataUrl);
      onChange({ logo: url });
      onToast('Логотип загружен. Не забудьте сохранить', 'success');
    } catch (e: any) {
      onToast(e?.message || 'Не удалось загрузить логотип', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <li className={`grid grid-cols-1 gap-4 border border-gray-200 bg-[#F8F8F5] p-4 md:grid-cols-[180px_minmax(0,1fr)_auto] ${store.hidden ? 'opacity-60' : ''}`}>
      <div className="space-y-2">
        <div className="flex aspect-[3/2] items-center justify-center border border-gray-200 bg-white p-3">
          {store.logo
            ? <img src={store.logo} alt={`Логотип ${store.name}`} className="max-h-full max-w-full object-contain" />
            : <span className="text-center text-xs text-gray-400">Без логотипа будет название</span>}
        </div>
        <div className="flex gap-2">
          <label htmlFor={fileId} className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 border border-gray-300 bg-white px-2 py-2 text-xs hover:bg-gray-50 focus-within:outline focus-within:outline-2 focus-within:outline-primary">
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
            {store.logo ? 'Заменить' : 'Логотип'}
            <input id={fileId} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" disabled={uploading}
              onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {store.logo ? (
            <button type="button" className="border border-gray-300 bg-white px-2 text-xs hover:bg-gray-50" onClick={() => onChange({ logo: '' })}>Убрать</button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-wider text-gray-500">Название</span>
          <input className={input} value={store.name} onChange={e => onChange({ name: e.target.value })} placeholder="Например, Bookstore Berlin" />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-wider text-gray-500">Город (можно пусто)</span>
          <input className={input} value={store.city || ''} onChange={e => onChange({ city: e.target.value })} placeholder="Онлайн, Варшава…" />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-[11px] uppercase tracking-wider text-gray-500">Ссылка на страницу издательства в магазине</span>
          <span className="flex gap-2">
            <input className={input} type="url" inputMode="url" value={store.url} onChange={e => onChange({ url: e.target.value.trim() })} placeholder="https://…" />
            {URL_OK.test(store.url) ? (
              <a href={store.url} target="_blank" rel="noopener noreferrer" className={iconBtn} title="Открыть ссылку" aria-label="Открыть ссылку">
                <ExternalLink size={14} />
              </a>
            ) : null}
          </span>
        </label>
        {books.length ? (
          <fieldset className="space-y-2 sm:col-span-2">
            <legend className="text-[11px] uppercase tracking-wider text-gray-500">Наши книги в этом магазине</legend>
            <div className="flex flex-wrap gap-2">
              {books.map(b => {
                const on = picked.has(b.id);
                return (
                  <label key={b.id} className={`flex cursor-pointer items-center gap-2 border px-2 py-1.5 text-sm focus-within:outline focus-within:outline-2 focus-within:outline-primary ${on ? 'border-primary bg-white' : 'border-gray-300 bg-white/60 text-gray-500'}`}>
                    <input type="checkbox" className="h-4 w-4" checked={on} onChange={e => toggleBook(b.id, e.target.checked)} />
                    {b.coverUrl ? <img src={b.coverUrl} alt="" className="h-9 w-6 object-cover" /> : null}
                    <span className="max-w-[180px] truncate">{b.title}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : null}
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" className="h-4 w-4" checked={!!store.hidden} onChange={e => onChange({ hidden: e.target.checked })} />
          Скрыть на сайте
        </label>
      </div>

      <div className="flex gap-2 md:flex-col">
        <button type="button" className={iconBtn} onClick={() => onMove(-1)} disabled={index === 0} aria-label="Выше" title="Выше"><ArrowUp size={14} /></button>
        <button type="button" className={iconBtn} onClick={() => onMove(1)} disabled={index === total - 1} aria-label="Ниже" title="Ниже"><ArrowDown size={14} /></button>
        <button type="button" className={`${iconBtn} border-red-200 text-red-600 hover:bg-red-50`} onClick={onRemove} aria-label="Удалить магазин" title="Удалить магазин"><Trash2 size={14} /></button>
      </div>
    </li>
  );
};

export const StoresEditor: React.FC<Props> = ({ onToast }) => {
  const { books } = useApp();
  const [data, setData] = useState<StoresFile | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newCode, setNewCode] = useState('');

  useEffect(() => {
    let off = false;
    fetch(`${import.meta.env.BASE_URL}content/stores.json?t=${Date.now()}`, { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then(d => { if (!off) setData(normalizeStores(d)); })
      .catch(() => { if (!off) setData({ countries: [] }); });
    return () => { off = true; };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const update = (fn: (countries: StoreCountry[]) => StoreCountry[]) => {
    setData(d => (d ? { countries: fn(d.countries) } : d));
    setDirty(true);
  };
  const patchCountry = (ci: number, patch: Partial<StoreCountry>) =>
    update(list => list.map((c, k) => (k === ci ? { ...c, ...patch } : c)));
  const patchStore = (ci: number, si: number, patch: Partial<Store>) =>
    update(list => list.map((c, k) => (k === ci ? { ...c, stores: c.stores.map((s, j) => (j === si ? { ...s, ...patch } : s)) } : c)));

  const used = new Set((data?.countries || []).map(c => c.code));
  const options = useMemo(() => {
    const coll = (a: string, b: string) => countryName(a, 'ru').localeCompare(countryName(b, 'ru'), 'ru');
    const europe = EUROPE.filter(c => !used.has(c)).sort(coll);
    const rest = allCountryCodes().filter(c => !used.has(c) && !EUROPE.includes(c)).sort(coll);
    return { europe, rest };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.countries.length, used.size]);

  const addCountry = () => {
    if (!newCode) return;
    update(list => [...list, { code: newCode, stores: [] }]);
    setNewCode('');
  };
  const addStore = (ci: number) =>
    update(list => list.map((c, k) => (k === ci ? { ...c, stores: [...c.stores, { id: `s-${Date.now().toString(36)}`, name: '', url: '' }] } : c)));
  const removeCountry = (ci: number) => {
    const c = data!.countries[ci];
    if (c.stores.length && !window.confirm(`Удалить страну «${countryName(c.code, 'ru')}» вместе с магазинами (${c.stores.length})?`)) return;
    update(list => list.filter((_, k) => k !== ci));
  };
  const removeStore = (ci: number, si: number) => {
    const s = data!.countries[ci].stores[si];
    if ((s.name || s.url) && !window.confirm(`Удалить магазин «${s.name || s.url}»?`)) return;
    update(list => list.map((c, k) => (k === ci ? { ...c, stores: c.stores.filter((_, j) => j !== si) } : c)));
  };

  const errors = useMemo(() => (data ? checkAll(data) : []), [data]);
  const storeCount = (data?.countries || []).reduce((n, c) => n + c.stores.filter(s => !s.hidden).length, 0);

  const save = async () => {
    if (!data || errors.length) return;
    setSaving(true);
    try {
      const clean: StoresFile = {
        countries: data.countries.map(c => ({
          code: c.code,
          ...(c.name?.trim() ? { name: c.name.trim() } : {}),
          stores: c.stores.map(s => {
            const o: Store = { id: s.id, name: s.name.trim(), url: s.url.trim() };
            if (s.logo) o.logo = s.logo;
            if (s.city?.trim()) o.city = s.city.trim();
            if (s.hidden) o.hidden = true;
            const ids = (s.books ?? []).filter(id => books.some(b => b.id === id));
            if (ids.length) o.books = ids;
            return o;
          }),
        })),
      };
      await contentStore.ghWritePublicFile('public/content/stores.json', clean, 'admin: where to buy');
      loadStores(true);
      setDirty(false);
      onToast('Сохранено. На сайте через 1–2 минуты', 'success');
    } catch (e: any) {
      onToast(e?.message || 'Не удалось сохранить', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!data) {
    return <section className="border border-primary/10 bg-white p-8"><Loader2 className="animate-spin" size={18} aria-label="Загрузка" /></section>;
  }

  return (
    <section className="space-y-6 border border-primary/10 bg-white p-5 md:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <p className="text-sm text-gray-500">
          {storeCount ? `Магазинов: ${storeCount}.` : 'Вкладка появится в меню, когда будет хотя бы один магазин.'}
        </p>
        <div className="flex flex-wrap gap-2">
          <a href={STORES_PATH} target="_blank" rel="noopener" className="inline-flex items-center gap-2 border border-primary/20 px-4 py-2 text-sm hover:bg-primary hover:text-white">
            <ExternalLink size={14} /> Страница
          </a>
          <button type="button" onClick={save} disabled={!dirty || saving || errors.length > 0}
            className="inline-flex items-center gap-2 bg-primary px-5 py-2 text-sm text-white hover:opacity-90 disabled:opacity-40">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Сохранить
          </button>
        </div>
      </div>

      {errors.length ? (
        <ul className="space-y-1 border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
          {errors.map(e => <li key={e}>{e}</li>)}
        </ul>
      ) : null}

      {data.countries.map((c, ci) => (
        <div key={c.code} className="space-y-4 border border-gray-200 p-4 md:p-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[180px] flex-1">
              <span className="block text-[11px] uppercase tracking-wider text-gray-500">Страна</span>
              <span className="block font-serif text-2xl">{countryName(c.code, 'ru')}</span>
            </div>
            <label className="block w-full space-y-1 sm:w-64">
              <span className="text-[11px] uppercase tracking-wider text-gray-500">Своё название (можно пусто)</span>
              <input className={input} value={c.name || ''} onChange={e => patchCountry(ci, { name: e.target.value })} placeholder={countryName(c.code, 'ru')} />
            </label>
            <div className="flex gap-2">
              <button type="button" className={iconBtn} onClick={() => update(list => move(list, ci, -1))} disabled={ci === 0} aria-label="Страну выше" title="Выше"><ArrowUp size={14} /></button>
              <button type="button" className={iconBtn} onClick={() => update(list => move(list, ci, 1))} disabled={ci === data.countries.length - 1} aria-label="Страну ниже" title="Ниже"><ArrowDown size={14} /></button>
              <button type="button" className={`${iconBtn} border-red-200 text-red-600 hover:bg-red-50`} onClick={() => removeCountry(ci)} aria-label="Удалить страну" title="Удалить страну"><Trash2 size={14} /></button>
            </div>
          </div>
          {c.name?.trim() ? <p className="text-xs text-gray-400">Своё название показывается на всех языках сайта.</p> : null}

          {c.stores.length ? (
            <ul className="space-y-3">
              {c.stores.map((s, si) => (
                <StoreRow
                  key={s.id}
                  store={s}
                  index={si}
                  total={c.stores.length}
                  onChange={patch => patchStore(ci, si, patch)}
                  onMove={d => update(list => list.map((x, k) => (k === ci ? { ...x, stores: move(x.stores, si, d) } : x)))}
                  onRemove={() => removeStore(ci, si)}
                  onToast={onToast}
                  books={books}
                />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">Магазинов пока нет, на сайте страна не показывается.</p>
          )}

          <button type="button" onClick={() => addStore(ci)} className="inline-flex items-center gap-2 border border-primary/20 px-4 py-2 text-sm hover:bg-primary hover:text-white">
            <Plus size={14} /> Магазин
          </button>
        </div>
      ))}

      <div className="flex flex-wrap items-end gap-3 border-t border-gray-200 pt-5">
        <label className="block w-full space-y-1 sm:w-72">
          <span className="text-[11px] uppercase tracking-wider text-gray-500">Новая страна</span>
          <select className={input} value={newCode} onChange={e => setNewCode(e.target.value)}>
            <option value="">Выберите страну…</option>
            <optgroup label="Европа">
              {options.europe.map(code => <option key={code} value={code}>{countryName(code, 'ru')}</option>)}
            </optgroup>
            <optgroup label="Другие">
              {options.rest.map(code => <option key={code} value={code}>{countryName(code, 'ru')}</option>)}
            </optgroup>
          </select>
        </label>
        <button type="button" onClick={addCountry} disabled={!newCode} className="inline-flex items-center gap-2 border border-primary/20 px-4 py-2 text-sm hover:bg-primary hover:text-white disabled:opacity-40">
          <Plus size={14} /> Добавить страну
        </button>
      </div>
    </section>
  );
};
