
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { Filter, X, ChevronDown, ChevronUp, RefreshCw, Check, LayoutGrid, List } from 'lucide-react';
import { useApp } from '../AppContext';
import { SortOption, Format } from '../types';
import { getBookFormats } from '../utils/bookVariants';

// Helper for Accordion Items
const FilterAccordion: React.FC<{ title: string; children: React.ReactNode; isOpen?: boolean }> = ({ title, children, isOpen = true }) => {
  return (
    <details className="group border-b border-primary/20" open={isOpen}>
      <summary className="flex justify-between items-center py-4 cursor-pointer list-none outline-none group-focus:text-accent">
        <span className="font-bold text-[14px]">{title}</span>
        <span className="transition-transform group-open:rotate-180">
           <ChevronDown size={14} />
        </span>
      </summary>
      <div className="pb-6 animate-fade-in">
        {children}
      </div>
    </details>
  );
};

const ProductSkeleton = () => (
    <div className="plate h-full overflow-hidden bg-white">
        <div className="h-[300px] bg-gray-200 animate-pulse"></div>
        <div className="p-5 space-y-4">
            <div className="h-6 bg-gray-200 w-3/4 animate-pulse"></div>
            <div className="h-4 bg-gray-200 w-1/2 animate-pulse"></div>
            <div className="h-8 bg-gray-200 w-full mt-4 animate-pulse"></div>
        </div>
    </div>
);

export const CatalogPage: React.FC = () => {
  const { t, books, genres, authors, region } = useApp();
  // Пока в каталоге мало книг, панель фильтров только занимает место.
  const showFilters = books.length > 6;
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => (typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches ? 'list' : 'grid'));
  const [isFiltering, setIsFiltering] = useState(false);
  
  // Local state for Price Range Inputs (debounced effectively by Update button or Blur)
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');

  // --- QUERY PARAMS STATE ---
  const searchQuery = searchParams.get('search');
  const activeGenres = searchParams.getAll('genre');
  const activeAuthors = searchParams.getAll('author');
  const activeFormats = searchParams.getAll('format') as Format[];
  const activeSort = (searchParams.get('sort') as SortOption) || 'default';
  const showPreorders = searchParams.get('preorder') === 'true';
  const hasPreorders = books.some(book => book.isPreorder);
  const showInStock = searchParams.get('instock') === 'true';
  const minPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : null;
  const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : null;

  // Fake loading effect on filter change
  useEffect(() => {
      setIsFiltering(true);
      const timer = setTimeout(() => setIsFiltering(false), 400);
      return () => clearTimeout(timer);
  }, [searchParams]);

  // Sync inputs with URL
  useEffect(() => {
      setMinPriceInput(minPrice?.toString() || '');
      setMaxPriceInput(maxPrice?.toString() || '');
  }, [minPrice, maxPrice]);

  // --- FILTERING LOGIC ---
  let filteredBooks = books.filter(book => {
    // 1. Text Search
    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = book.title.toLowerCase().includes(q);
        const matchesAuthor = book.author.toLowerCase().includes(q);
        const matchesISBN = book.variants.some(v => v.isbn.toLowerCase().includes(q));
        if (!matchesTitle && !matchesAuthor && !matchesISBN) return false;
    }
    
    // 2. Taxonomy
    if (activeGenres.length > 0 && !book.genre.some(g => activeGenres.includes(g))) return false;
    if (activeAuthors.length > 0 && !activeAuthors.includes(book.author)) return false;

    // 3. Formats
    if (activeFormats.length > 0) {
        const hasFormat = getBookFormats(book).some(format => activeFormats.includes(format));
        if (!hasFormat) return false;
    }

    // 4. Availability
    if (showPreorders && !book.isPreorder) return false;
    if (showInStock && book.stock <= 0) return false;

    // 5. Price Range
    if (minPrice !== null && book.price < minPrice) return false;
    if (maxPrice !== null && book.price > maxPrice) return false;

    return true;
  });

  // --- SORTING LOGIC ---
  filteredBooks = filteredBooks.sort((a, b) => {
      switch (activeSort) {
          case 'newest':
              return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
          case 'price_asc':
              return a.price - b.price;
          case 'price_desc':
              return b.price - a.price;
          case 'alpha_asc':
              return a.title.localeCompare(b.title);
          default:
              // Default: Promote 'new' and 'bestseller'
              const scoreA = (a.badges.includes('new') ? 2 : 0) + (a.badges.includes('bestseller') ? 1 : 0);
              const scoreB = (b.badges.includes('new') ? 2 : 0) + (b.badges.includes('bestseller') ? 1 : 0);
              return scoreB - scoreA;
      }
  });

  // --- PAGINATION MOCK ---
  const [displayLimit, setDisplayLimit] = useState(12);
  const visibleBooks = filteredBooks.slice(0, displayLimit);
  const handleLoadMore = () => setDisplayLimit(prev => prev + 12);

  // --- HANDLERS ---
  const updateParams = (key: string, value: string | null, mode: 'toggle' | 'set' = 'toggle') => {
    setSearchParams(prev => {
      const newParams = new URLSearchParams(prev);
      if (value === null) {
          newParams.delete(key);
          return newParams;
      }

      if (mode === 'set') {
          newParams.set(key, value);
      } else {
          const current = newParams.getAll(key);
          if (current.includes(value)) {
            newParams.delete(key);
            current.filter(c => c !== value).forEach(c => newParams.append(key, c));
          } else {
            newParams.append(key, value);
          }
      }
      return newParams;
    });
  };

  const applyPriceFilter = () => {
      setSearchParams(prev => {
          const p = new URLSearchParams(prev);
          if (minPriceInput) p.set('minPrice', minPriceInput); else p.delete('minPrice');
          if (maxPriceInput) p.set('maxPrice', maxPriceInput); else p.delete('maxPrice');
          return p;
      });
  };

  const clearAllFilters = () => {
      setSearchParams({});
      setDisplayLimit(12);
  };

  const sortOptions: SortOption[] = ['default', 'newest', 'price_asc', 'price_desc', 'alpha_asc'];
  const allFormats: Format[] = ['hardcover', 'paperback', 'digital', 'special_edition'];

  return (
    <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
      
      {/* 1. CATALOG HEADER */}
      <div className="border-b border-primary/10 px-5 py-10 md:px-12 md:py-16 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 relative z-20">
        <div>
            <h1 className="text-[2.8rem] md:text-[4.6rem] font-serif leading-[0.95] tracking-[-0.015em] text-primary break-words">
                {searchQuery ? t('catalog.title_search') : t('catalog.title_all')}
            </h1>
            <div className="flex items-center gap-4 mt-6">
               <span className="font-mono text-[14px] text-primary/65">
                  {t('catalog.items_count', { count: filteredBooks.length })}
               </span>
               {(activeGenres.length > 0 || activeAuthors.length > 0 || minPrice || maxPrice) && (
                   <button onClick={clearAllFilters} className="text-[14px] underline text-red-500 hover:no-underline">
                      {t('catalog.filters.clear_all')}
                   </button>
               )}
            </div>
        </div>
        
        {/* Sort & View Tools (Desktop) */}
        <div className="flex gap-4 hidden md:flex">
            {/* View Toggle */}
            <div style={{ ['--rx' as string]: '999px' }} className="rx flex overflow-hidden bg-white p-1">
                <button 
                    onClick={() => setViewMode('grid')}
                    className={`rounded-full p-3 transition-colors ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-primary hover:bg-gray-100'}`}
                    title={t('catalog.view_grid')}
                >
                    <LayoutGrid size={16} />
                </button>
                <button 
                    onClick={() => setViewMode('list')}
                    className={`rounded-full p-3 transition-colors ${viewMode === 'list' ? 'bg-primary text-white' : 'text-primary hover:bg-gray-100'}`}
                    title={t('catalog.view_list')}
                >
                    <List size={16} />
                </button>
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
                <button 
                    onClick={() => setSortOpen(!sortOpen)}
                    className="flex h-full min-w-[220px] items-center justify-between gap-4 rounded-full bg-white px-6 py-3 text-[14.5px] transition-colors hover:bg-primary hover:text-white"
                >
                    <span>{t('catalog.sort_by')}: <span className="font-bold ml-1">{t(`catalog.sort_options.${activeSort}`)}</span></span>
                    <ChevronDown size={14} className={`transition-transform ${sortOpen ? 'rotate-180' : ''}`} />
                </button>
                
                {sortOpen && (
                    <div className="plate absolute right-0 top-full z-20 mt-2 w-full overflow-hidden bg-white py-2 shadow-[0_24px_50px_-28px_rgba(14,23,38,.55)] animate-fade-in">
                        {sortOptions.map(opt => (
                            <button
                                key={opt}
                                onClick={() => {
                                    updateParams('sort', opt, 'set');
                                    setSortOpen(false);
                                }}
                                className={`block w-full text-left px-6 py-3 font-mono text-[14px] hover:bg-bg transition-colors ${activeSort === opt ? 'bg-primary text-white hover:bg-primary hover:text-white' : ''}`}
                            >
                                {t(`catalog.sort_options.${opt}`)}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:min-h-[calc(100vh-80px)] relative">
        
        {/* 2. SIDEBAR FILTERS (Sticky) */}
        {showFilters && <aside className="hidden md:block w-[300px] xl:w-[360px] border-r border-primary/12 bg-[#F5F2EB] flex-shrink-0 relative z-10">
           <div className="sticky top-[76px] h-[calc(100vh-76px)] overflow-y-auto custom-scrollbar p-8">
              
              {/* Removed Active Filters Block as requested */}

              {/* Price Range */}
              <FilterAccordion title={t('catalog.filters.price_range')}>
                 <div className="flex items-center gap-2 mb-4">
                    <input 
                       type="number" 
                       placeholder="Min"
                       value={minPriceInput}
                       onChange={e => setMinPriceInput(e.target.value)}
                       className="w-full rounded-full border border-primary/20 bg-white px-4 py-2 text-[14.5px] outline-none focus:border-accent"
                    />
                    <span className="text-gray-400">-</span>
                    <input 
                       type="number" 
                       placeholder="Max"
                       value={maxPriceInput}
                       onChange={e => setMaxPriceInput(e.target.value)}
                       className="w-full rounded-full border border-primary/20 bg-white px-4 py-2 text-[14.5px] outline-none focus:border-accent"
                    />
                 </div>
                 <button onClick={applyPriceFilter} className="w-full bg-primary text-white py-2 text-[14px] font-bold hover:bg-accent transition-colors">{t('catalog.filters.apply')}</button>
              </FilterAccordion>

              {/* Availability */}
              <FilterAccordion title={t('catalog.filters.availability')}>
                 <label className="flex items-center gap-3 cursor-pointer group mb-2">
                    <div className={`w-4 h-4 border border-primary flex items-center justify-center transition-colors ${showInStock ? 'bg-primary' : 'bg-white'}`}>
                        {showInStock && <Check size={10} className="text-white" />}
                    </div>
                    <span className="text-sm font-mono text-gray-600 group-hover:text-primary">{t('catalog.filters.in_stock')}</span>
                    <input type="checkbox" className="hidden" checked={showInStock} onChange={() => updateParams('instock', showInStock ? 'false' : 'true', 'set')} />
                 </label>
                 {hasPreorders && <label className="flex items-center gap-3 cursor-pointer group">
                    <div className={`w-4 h-4 border border-primary flex items-center justify-center transition-colors ${showPreorders ? 'bg-primary' : 'bg-white'}`}>
                        {showPreorders && <Check size={10} className="text-white" />}
                    </div>
                    <span className="text-sm font-mono text-gray-600 group-hover:text-primary">{t('nav.preorder')}</span>
                    <input type="checkbox" className="hidden" checked={showPreorders} onChange={() => updateParams('preorder', showPreorders ? 'false' : 'true', 'set')} />
                 </label>}
              </FilterAccordion>

              {/* Format */}
              <FilterAccordion title={t('catalog.filters.format')}>
                 <div className="flex flex-col gap-2">
                    {allFormats.map(f => (
                       <label key={f} className="flex items-center gap-3 cursor-pointer group">
                          <div className={`w-4 h-4 border border-primary flex items-center justify-center transition-colors ${activeFormats.includes(f) ? 'bg-primary' : 'bg-transparent'}`}>
                             {activeFormats.includes(f) && <div className="w-2 h-2 bg-white rounded-none" />}
                          </div>
                          <span className={`text-sm font-mono ${activeFormats.includes(f) ? 'text-primary font-bold' : 'text-gray-500 group-hover:text-primary'}`}>{t(`catalog.formats.${f}`)}</span>
                          <input type="checkbox" className="hidden" checked={activeFormats.includes(f)} onChange={() => updateParams('format', f)} />
                       </label>
                    ))}
                 </div>
              </FilterAccordion>

              {/* Genres - REMOVED */}

              {/* Authors */}
              <FilterAccordion title={t('catalog.filters.authors')}>
                 <div className="flex flex-col gap-2">
                    {authors.map(a => (
                       <label key={a} className="flex items-center gap-3 cursor-pointer group">
                          <div className={`w-4 h-4 border border-primary flex items-center justify-center transition-colors ${activeAuthors.includes(a) ? 'bg-primary' : 'bg-transparent'}`}>
                             {activeAuthors.includes(a) && <div className="w-2 h-2 bg-white rounded-none" />}
                          </div>
                          <span className={`text-sm font-serif ${activeAuthors.includes(a) ? 'text-primary font-bold italic' : 'text-gray-500 group-hover:text-primary'}`}>{a}</span>
                          <input type="checkbox" className="hidden" checked={activeAuthors.includes(a)} onChange={() => updateParams('author', a)} />
                       </label>
                    ))}
                 </div>
              </FilterAccordion>

           </div>
        </aside>}

        {/* Mobile Filter Button */}
        {showFilters && <div className="md:hidden sticky top-[58px] z-30 flex items-center justify-between border-b border-primary/10 bg-[#F5F2EB] px-5 py-3">
            <span className="font-mono text-xs font-bold">{t('catalog.results_count', { count: filteredBooks.length })}</span>
            <button onClick={() => setMobileFiltersOpen(true)} className="btn btn-sm btn-dark">
                {t('catalog.filters.title')} <Filter size={14}/>
            </button>
        </div>}

        {/* 3. PRODUCT GRID / LIST */}
        <div className="flex-1">
           {isFiltering ? (
               <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3' : 'flex flex-col'}`}>
                   {Array.from({length: 6}).map((_, i) => <ProductSkeleton key={i} />)}
               </div>
           ) : visibleBooks.length > 0 ? (
               <>
                   <div className={`${viewMode === 'grid' ? 'grid grid-cols-2 gap-x-5 gap-y-12 px-5 py-10 [--shelf-gap:1.25rem] sm:gap-x-8 sm:[--shelf-gap:2rem] md:px-12 md:py-14 lg:grid-cols-3 xl:grid-cols-4' : 'flex flex-col gap-4 px-5 py-8 md:gap-5 md:px-12 md:py-12'}`}>
                      {visibleBooks.map(book => (
                         <ProductCard key={book.id} book={book} viewMode={viewMode} />
                      ))}
                   </div>
                   
                   {/* Load More / Pagination */}
                   {filteredBooks.length > visibleBooks.length && (
                       <div className="flex justify-center px-5 pb-16 pt-4">
                           <button 
                             onClick={handleLoadMore}
                             className="btn btn-line group"
                           >
                              <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
                              {t('catalog.load_more')} ({filteredBooks.length - visibleBooks.length})
                           </button>
                       </div>
                   )}
               </>
           ) : (
               <div className="h-full flex flex-col items-center justify-center px-6 py-16 md:p-20 text-center">
                  <div className="w-16 h-16 border border-primary/20 flex items-center justify-center rounded-full mb-6">
                      <X size={28} className="text-primary/40" aria-hidden="true" />
                  </div>
                  <p className="mb-6 max-w-sm font-serif text-2xl leading-snug text-primary">
                    {searchQuery ? t('catalog.no_results_for', { query: searchQuery }) : t('catalog.filters.no_results')}
                  </p>
                  <button onClick={clearAllFilters} className="btn btn-dark">
                      {t('catalog.show_all')}
                  </button>
               </div>
           )}
        </div>
      </div>

       {/* 4. MOBILE FILTERS OVERLAY */}
       {mobileFiltersOpen && (
         <div className="fixed inset-0 z-50 bg-[#F5F2EB] flex flex-col animate-fade-in">
            <div className="flex items-center justify-between border-b border-primary/10 px-5 py-4">
               <h2 className="text-3xl font-serif">{t('catalog.filters.title')}</h2>
               <button onClick={() => setMobileFiltersOpen(false)} className="flex w-11 items-center justify-center"><X size={24}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
                
                {/* Mobile Sort */}
                <div>
                    <h3 className="font-bold mb-4 border-b border-primary/20 pb-2">{t('catalog.sort_by')}</h3>
                    <div className="flex flex-wrap gap-2">
                        {sortOptions.map(opt => (
                            <button
                                key={opt}
                                onClick={() => updateParams('sort', opt, 'set')}
                                className={`rounded-full border px-5 py-2 text-[14.5px] ${activeSort === opt ? 'bg-primary text-white border-primary' : 'border-transparent bg-white'}`}
                            >
                                {t(`catalog.sort_options.${opt}`)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Mobile Authors */}
                {authors.length > 0 && (
                  <div>
                    <h3 className="font-bold mb-4 border-b border-primary/20 pb-2">{t('catalog.filters.authors')}</h3>
                    <div className="flex flex-col gap-3">
                      {authors.map(a => (
                        <label key={a} className="flex items-center gap-3 cursor-pointer group">
                          <div className={`w-5 h-5 border border-primary flex items-center justify-center flex-shrink-0 transition-colors ${activeAuthors.includes(a) ? 'bg-primary' : 'bg-transparent'}`}>
                            {activeAuthors.includes(a) && <div className="w-2.5 h-2.5 bg-white" />}
                          </div>
                          <span className={`text-sm font-serif ${activeAuthors.includes(a) ? 'text-primary font-bold italic' : 'text-gray-600'}`}>{a}</span>
                          <input type="checkbox" className="hidden" checked={activeAuthors.includes(a)} onChange={() => updateParams('author', a)} />
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mobile Availability */}
                <div>
                  <h3 className="font-bold mb-4 border-b border-primary/20 pb-2">{t('catalog.filters.availability')}</h3>
                  <div className="flex flex-wrap gap-2">
                    {['instock', ...(hasPreorders ? ['preorder'] : [])].map(opt => {
                      const paramKey = opt === 'instock' ? 'instock' : 'preorder';
                      const active = searchParams.get(paramKey) === 'true';
                      return (
                        <button key={opt} onClick={() => updateParams(paramKey, active ? null : 'true', 'set')}
                          className={`rounded-full border px-5 py-2 text-[14.5px] ${active ? 'bg-primary text-white border-primary' : 'border-transparent bg-white'}`}>
                          {t(`catalog.filters.${opt}`)}
                        </button>
                      );
                    })}
                  </div>
                </div>
            </div>

            <div className="border-t border-primary/10 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
               <button onClick={() => setMobileFiltersOpen(false)} className="btn btn-dark w-full">
                   {t('catalog.filters.view_results', { count: filteredBooks.length })}
               </button>
            </div>
         </div>
      )}
    </div>
  );
};
