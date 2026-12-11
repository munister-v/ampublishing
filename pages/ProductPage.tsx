
import React, { useEffect } from 'react';
import { useParams, Link, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../AppContext';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { PurchaseLink } from '../types';
import { formatLabel } from '../utils/formatLabel';
import { getActivePurchaseLinks, getShopifyPurchaseLink, isShopifyPurchaseLink } from '../utils/purchaseLinks';
import { analytics } from '../services/analytics';
import { toGenitiveRu } from '../utils/declension';
import { findBookByRouteId, getBookPath, isAliasRoute } from '../utils/bookRoutes';
import { BookSpread } from '../components/BookSpread';
import { CollapsibleOnPhone } from '../components/CollapsibleOnPhone';
import { StickyBuyBar } from '../components/StickyBuyBar';
import { getPrimaryBookVariant } from '../utils/bookVariants';

/** Картина за обложкой: своя у каждой книги, все из общественного достояния (Wikimedia Commons). */
const PAINTINGS: Record<string, { file: string; pos: string; caption: string }> = {
  'seryy-dol': { file: 'friedrich.jpg', pos: '50% 60%', caption: 'К. Д. Фридрих · Аббатство в дубовом лесу · 1810' },
  'v-tantse-delyuziy': { file: 'monet.jpg', pos: '40% 50%', caption: 'К. Моне · Сорока · 1869' },
  'orden-ne-spravedlivosti': { file: 'bruegel.jpg', pos: '55% 50%', caption: 'П. Брейгель · Охотники на снегу · 1565' },
  'ambook-001': { file: 'caillebotte.jpg', pos: '60% 50%', caption: 'Г. Кайботт · Парижская улица. Дождь · 1877' },
};
const PAINTING_LIST = Object.values(PAINTINGS);
const paintingFor = (id: string) =>
  PAINTINGS[id] ?? PAINTING_LIST[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % PAINTING_LIST.length];

export const ProductPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { region, t, addRecentlyViewed, books, language, checkAgeGate } = useApp();
  const book = findBookByRouteId(books, id);
  const relatedBooks = book ? books.filter(b => b.genre[0] === book.genre[0] && b.id !== book.id).slice(0, 4) : [];

  useEffect(() => {
    if (book) addRecentlyViewed(book);
  }, [book, id]);

  if (!book) {
    return (
      <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px] min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-gray-500 mb-6">404</p>
        <h1 className="font-serif text-3xl md:text-4xl text-primary mb-8">{t('product.not_found')}</h1>
        <Link to="/catalog" className="inline-flex min-h-[48px] items-center gap-2 border border-primary px-8 py-3 uppercase text-xs font-bold tracking-widest hover:bg-primary hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
 {t('product.back_to_catalog')}
        </Link>
      </div>
    );
  }
  if (isAliasRoute(book, id)) return <Navigate to={getBookPath(book)} replace />;

  // The editorial site links to the real Shopify product page. Shopify owns
  // quantity, live price, availability, payment, and delivery.
  const shopifyLink = getShopifyPurchaseLink(book);
  const secondaryPurchaseLinks = getActivePurchaseLinks(book).filter((link): link is PurchaseLink => !isShopifyPurchaseLink(link));
  const mainVariant = getPrimaryBookVariant(book, language);
  const hasLocalPrice = book.price > 0;
  const actionLabel = book.isPreorder ? t('product.preorder_in_shop') : t('product.buy_in_shop');

  const handleShopClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!shopifyLink) return;
    analytics.shopifyBuyClick(book.id, shopifyLink.url, 'product_page');

    if (book.badges.includes('18+')) {
      event.preventDefault();
      checkAgeGate(book, () => window.location.assign(shopifyLink.url));
    }
  };

  // Build a compact, data-driven spec list (only real values are shown)
  const specs: { label: string; value: string }[] = [
    { label: t('product.details.year'), value: String(book.details.year || '') },
    { label: t('product.details.pages'), value: book.details.pages ? String(book.details.pages) : '' },
    { label: t('product.format'), value: mainVariant ? formatLabel(mainVariant.format, language) : '' },
    { label: t('product.language'), value: mainVariant ? mainVariant.language.toUpperCase() : '' },
    { label: t('product.details.publisher'), value: book.details.publisher || '' },
    { label: t('product.details.dimensions'), value: book.details.dimensions || '' },
    { label: t('product.details.weight'), value: book.details.weight || '' },
    { label: t('product.details.isbn'), value: mainVariant?.isbn || '' },
  ].filter(s => s.value.trim() !== '');

  const scrollToBuy = () => {
    document.getElementById('buy-elsewhere')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Drop stray editorial label lines like "Аннотация:" — the section already has its own heading
  const isLabelLine = (s: string) => {
    const t = s.trim();
    return t.length > 0 && t.length <= 30 && t.endsWith(':') && !t.includes('. ');
  };
  const aboutParas = (book.story?.about ?? []).filter(p => p.trim() !== '' && !isLabelLine(p));

  return (
    <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
      {shopifyLink && (
        <StickyBuyBar
          targetId="buy-box"
          href={shopifyLink.url}
          label={actionLabel}
          price={hasLocalPrice ? `${book.price.toFixed(2)} ${region.currency}` : ''}
          onClick={handleShopClick}
        />
      )}
      {/* HEADER NAV */}
      <div className="border-b border-primary/10 px-5 md:px-12 py-1 flex justify-between items-center bg-[#F5F2EB]/90 backdrop-blur-md sticky top-[58px] md:top-[76px] z-20">
         {/* Пришли с другой страницы сайта (главная, новости) — «Назад» возвращает туда же;
             по прямой ссылке остаётся ход в каталог. */}
         <Link
            to="/catalog"
            onClick={(e) => {
               if ((window.history.state?.idx ?? 0) > 0) { e.preventDefault(); navigate(-1); }
            }}
            className="flex min-h-[44px] items-center gap-2 text-[12px] uppercase font-bold hover:text-accent"
         >
 {(window.history.state?.idx ?? 0) > 0 ? t('product.back_previous') : t('product.back_to_catalog')}
         </Link>
         <span className="font-mono text-[12px]">{mainVariant?.isbn || ''}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 border-b border-primary/15">
         
         {/* LEFT: IMAGE (Sticky) */}
         <div className="relative flex h-[min(64svh,560px)] items-center justify-center overflow-hidden bg-[#1b1f24] p-8 sm:h-[68vh] md:p-10 lg:sticky lg:top-[120px] lg:h-[calc(100vh-120px)] lg:p-20">
             {(() => {
               const art = paintingFor(book.id);
               return (
                 <>
                   <img src={`${import.meta.env.BASE_URL}images/paintings/${art.file}`} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: art.pos }} />
                   <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,14,20,.05)_0%,rgba(10,14,20,.45)_100%)]" />
                   <p className="pointer-events-none absolute bottom-3 left-4 right-4 text-right font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,.6)]">{art.caption}</p>
                 </>
               );
             })()}
             <div className="relative aspect-[2/3] w-[56%] max-w-[300px] animate-fade-in sm:w-auto sm:max-w-none sm:h-[78%] lg:h-full lg:max-h-[560px]">
                <img
                  src={book.coverUrl}
                  alt={book.title}
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full object-contain shadow-[0_40px_70px_-25px_rgba(0,0,0,.75),0_4px_14px_rgba(0,0,0,.3)]"
                />
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[6%] bg-[linear-gradient(90deg,rgba(0,0,0,.28),rgba(255,255,255,.15)_50%,rgba(0,0,0,0))]" />
             </div>
         </div>

         {/* RIGHT: INFO (Scrollable) */}
         <div className="flex flex-col lg:min-h-[calc(100vh-120px)]">
            
            <div className="p-6 md:p-16 flex-1">
               <div className="mb-10">
                  <div className="flex flex-wrap items-center gap-3 mb-5">
                     <span className="eyebrow">{book.genre[0]}</span>
                     {book.isPreorder ? (
                       <span className="inline-flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-widest text-accent">
                         <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" aria-hidden="true" />
                         {t('product.preorder')}
                       </span>
                     ) : shopifyLink ? (
                       <span className="inline-flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-widest text-primary/70">
                         <span className="w-1.5 h-1.5 rounded-full bg-green-700 inline-block" aria-hidden="true" />
                         {t('product.available_in_shop')}
                       </span>
                     ) : (
                       <span className="inline-flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-widest text-gray-400">
                         <span className="w-1.5 h-1.5 rounded-full bg-gray-400 inline-block" aria-hidden="true" />
                         {t('product.out_of_stock')}
                       </span>
                     )}
                  </div>
                  <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-serif leading-[0.9] text-primary mb-6 break-words hyphens-auto">
                    {book.title}
                  </h1>
                  <p className="text-lg md:text-xl font-mono text-[12px] uppercase tracking-[0.16em] text-primary/65">
                    {t('product.by_author')} {language === 'ru' ? (book.authorGenitive?.trim() || toGenitiveRu(book.author)) : book.author}
                  </p>
               </div>

               {/* Keep the only checkout action in the first information screen. */}
               <div id="buy-box" className="mb-10">
                  <div className="flex flex-col gap-4">
                     {(hasLocalPrice || !shopifyLink) && <div className="flex justify-between items-baseline gap-4">
                        <span className="shrink-0 font-mono text-[12px] uppercase tracking-[0.18em] text-primary/65">{t('product.purchase')}</span>
                        {hasLocalPrice || !shopifyLink ? (
                          <span className={`${hasLocalPrice ? 'text-4xl font-serif' : 'text-[12px] sm:text-xs font-mono uppercase tracking-[0.12em] sm:tracking-[0.16em] leading-snug'} text-right text-primary`}>
                            {hasLocalPrice ? `${book.price.toFixed(2)} ${region.currency}` : t('product.price_in_shop')}
                          </span>
                        ) : null}
                     </div>}

                     {shopifyLink ? (
                       <>
                         <a
                           href={shopifyLink.url}
                           onClick={handleShopClick}
                           className="btn btn-dark w-full min-h-[56px]"
                         >
                           {actionLabel}
                         </a>
                         <p className="text-center font-mono text-[12px] leading-relaxed uppercase tracking-[0.12em] text-primary/60">
                           {t('product.shop_checkout_note')}
                         </p>
                       </>
                     ) : (
                       secondaryPurchaseLinks.length > 0 ? (
                         <button
                            onClick={scrollToBuy}
                            className="btn btn-dark w-full min-h-[56px]"
                         >
                            {t('product.where_to_buy')}
                         </button>
                       ) : (
                         <a
                            href={`mailto:info@ampublishing.org?subject=${encodeURIComponent(`${t('product.ask_price')}: ${book.title}`)}`}
                            className="btn btn-dark w-full min-h-[56px]"
                         >
                            {t('product.ask_price')}
                         </a>
                       )
                     )}
                  </div>
               </div>

               {specs.length > 0 && (
                 <dl className="grid grid-cols-2 border-t border-primary/15 sm:grid-cols-3">
                    {specs.map((s, i) => (
                      <div key={i} className="border-b border-primary/10 py-5 pr-4">
                         <dt className="block text-[12px] uppercase text-gray-400 mb-2 tracking-widest">{s.label}</dt>
                         <dd className="font-mono text-base leading-tight">{s.value}</dd>
                      </div>
                    ))}
                 </dl>
               )}

               {secondaryPurchaseLinks.length > 0 ? (
                 <section id="buy-elsewhere" className="border-t border-primary/15 py-8 md:py-10 scroll-mt-32">
                    <p className="mb-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-primary/55">
                       {t('product.buy_elsewhere_title')}
                    </p>
                    <div className="flex flex-wrap gap-3">
                       {secondaryPurchaseLinks.map(link => (
                          <a
                            key={link.id}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-line"
                          >
                             {link.label}
                          </a>
                       ))}
                    </div>
                 </section>
               ) : null}

            </div>

         </div>
      </div>

      {/* STORY SECTION */}
      {book.story && (book.story.quote || (book.story.about?.length ?? 0) > 0 || book.story.featureImageUrl) ? (
        <div className="border-t border-primary/15 bg-white">

          {/* Opening quote */}
          {book.story.quote ? (
            <div className="border-b border-primary/15 px-6 md:px-24 py-16 md:py-28">
              <div className="max-w-4xl mx-auto text-center">
                <span className="block font-serif text-6xl md:text-8xl leading-none text-accent mb-4 select-none">“</span>
                <blockquote className="text-3xl md:text-5xl font-serif italic leading-snug text-primary">
                  {book.story.quote}
                </blockquote>
                {book.story.quoteSource ? (
                  <p className="mt-8 font-mono text-xs uppercase tracking-[0.18em] text-gray-400">— {book.story.quoteSource}</p>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Feature image */}
          {book.story.featureImageUrl ? (
            <div className="border-b border-primary/15">
              <img src={book.story.featureImageUrl} alt={book.title} className="w-full max-h-[70vh] object-cover" loading="lazy" />
            </div>
          ) : null}

          {/* About */}
          {aboutParas.length > 0 ? (
            <div className="border-b border-primary/15">
              <div className="px-8 py-6 border-b border-primary/15">
                <h2 className="font-mono text-[12px] uppercase tracking-[0.18em] text-gray-400">{t('product.about_book')}</h2>
              </div>
              {/* Строка была ~123 знака — вдвое шире нормы чтения. Сузили меру,
                  но колонку центрируем: прижатая влево, она оставляла полэкрана
                  пустоты справа. Гарнитура — та же серифная, что в отрывке и
                  биографии: соседние блоки прозы разными шрифтами читались как
                  недоделка. */}
              {/* Тёплая подложка — та же, что под отрывком: аннотация и отрывок
                  идут подряд, и на белом фоне этот блок висел в пустоте, тогда
                  как соседний лежал на бумаге.

                  Абзацы отбиваются пробелом, а не красной строкой: это не
                  сплошная проза, а издательская аннотация, и набор у неё должен
                  отличаться от отрывка, иначе два соседних блока сливаются. */}
              <div className="bg-[#EFEBE3] px-8 py-14 md:px-16 md:py-24">
                <div className="mx-auto max-w-[40rem]">
                  {/* Короткий штрих вместо пустоты над текстом — даёт колонке
                      верхнюю точку опоры, как зачин на шмуцтитуле. */}
                  <span aria-hidden className="mx-auto mb-10 block h-px w-16 bg-accent/50" />

                  {aboutParas.map((para, i) => (
                    <p
                      key={i}
                      className={
                        'font-serif ' +
                        (i === 0
                          // Первый абзац — вводный: крупнее и темнее, он держит
                          // начало и задаёт, с чего читать.
                          ? 'text-[1.3rem] leading-[1.7] text-primary md:text-[1.5rem] md:leading-[1.65]'
                          : 'mt-6 text-[1.12rem] leading-[1.8] text-primary/80 md:text-[1.22rem] md:leading-[1.85]')
                      }
                    >
                      {para}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {/* Themes */}
          {(book.story.themes?.length ?? 0) > 0 ? (
            <div className="border-b border-primary/15">
              <div className="px-8 py-6 border-b border-primary/15 bg-primary text-white">
                <h2 className="font-mono text-[12px] uppercase tracking-[0.18em] text-white/60">{t('product.themes')}</h2>
              </div>
              {/* Секция шла от края до края, пока соседние выровнены по общей
                  колонке, — держим те же поля и ту же меру, что у отрывка.

                  Разделители раньше были заданы `border-primary` — тёмным по
                  тёмному фону, то есть невидимыми. Теперь это светлые волоски. */}
              <div className="bg-primary px-8 py-14 text-white md:px-16 md:py-20">
                <div
                  className={`mx-auto grid max-w-[74rem] grid-cols-1 gap-y-10 sm:grid-cols-2 sm:gap-x-10 ${
                    book.story.themes!.length >= 4 ? 'xl:grid-cols-4' : 'xl:grid-cols-3'
                  }`}
                >
                  {book.story.themes!.map((theme, i) => (
                    <div
                      key={i}
                      className="border-t border-white/15 pt-5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0"
                    >
                      <span className="block font-mono text-[12px] uppercase tracking-widest text-accent">
                        0{i + 1}
                      </span>
                      {/* Заголовки разной длины: сверху они выровнены по волоску,
                          и колонки читаются как один ряд, даже когда одна тема в
                          строку, а другая в две. */}
                      <h3 className="mt-4 font-serif text-[1.4rem] leading-[1.3] md:text-2xl">
                        {theme.title}
                      </h3>
                      {/* Описания у тем не заполнены ни у одной книги — пустой
                          абзац только раздвигал карточку. Показываем, если есть. */}
                      {theme.text?.trim() ? (
                        <p className="mt-3 text-sm leading-relaxed text-white/70">{theme.text}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {(book.story.excerpt?.length ?? 0) > 0 ? (
            <div className="border-b border-primary/15">
              <div className="px-8 py-6 border-b border-primary/15 flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="font-mono text-[12px] uppercase tracking-[0.18em] text-gray-400">{t('product.excerpt')}</h2>
                <span className="font-mono text-[12px] uppercase tracking-[0.18em] text-gray-300">
                  {book.title}
                </span>
              </div>
              {/* Тёплая подложка + белая «страница» поверх: колонка текста
                  перестаёт висеть в пустоте и читается как разворот книги. */}
              <div className="px-4 py-10 md:px-10 md:py-16 bg-[#EFEBE3]">
                {/*
                  Набор по книжным правилам, а не «цитата на три страницы»:
                  — прямое начертание, курсив тут был на всём отрывке и убивал
                    читаемость длинной прозы (курсив — для акцента, не для тела);
                  — абзацы отбиваются красной строкой, а не пустотой между ними,
                    так читается непрерывный текст в книге;
                  — первый абзац без отступа и с буквицей — типографская норма.
                */}
                {/* На широком экране лист шире: две колонки должны держать
                    норму строки, в 52rem они выходили по ~35 знаков. */}
                <div className="mx-auto max-w-[52rem] lg:max-w-[74rem] bg-white px-7 py-12 md:px-16 md:py-20 lg:px-20 ring-1 ring-primary/[0.06] shadow-[0_2px_4px_rgba(4,15,30,0.03),0_30px_70px_-40px_rgba(4,15,30,0.35)]">
                  <CollapsibleOnPhone more={t('product.excerpt_more')} less={t('product.excerpt_less')} collapsedClass="max-h-[30rem]">
                    <BookSpread
                      paragraphs={book.story.excerpt}
                      labels={{
                        prev: t('product.spread_prev'),
                        next: t('product.spread_next'),
                        of: t('product.spread_of'),
                      }}
                      paragraphClass={(i) =>
                        "font-serif text-primary/90 " +
                        "text-[1.15rem] leading-[1.8] md:text-[1.32rem] md:leading-[1.85] " +
                        (i === 0
                          ? "first-letter:float-left first-letter:mr-4 first-letter:mt-2 " +
                            "first-letter:font-serif first-letter:text-[4.6rem] first-letter:leading-[0.76] " +
                            "first-letter:text-accent md:first-letter:text-[5.6rem] " +
                            // Первая строка капителью — классический зачин главы,
                            // мягко вводит в текст без лишней графики.
                            "first-line:tracking-[0.04em] first-line:text-primary"
                          : "indent-8 md:indent-12")
                      }
                      footer={
                        /* Отрывок обрывается на середине главы — читателю нужен знак,
                           что текст закончился намеренно, а не «недогрузился». */
                        <div className="mt-12 text-center">
                          <span className="block font-serif text-2xl leading-none text-accent/70">❧</span>
                          <span className="mt-4 block font-mono text-[12px] uppercase tracking-[0.18em] text-gray-400">
                            {t('product.excerpt_end')}
                          </span>
                        </div>
                      }
                    />
                  </CollapsibleOnPhone>
                </div>
              </div>
            </div>
          ) : null}

          {/* Author bio */}
          {(book.story.authorBio?.length ?? 0) > 0 ? (
            <div className="border-b border-primary/15">
              <div className="px-8 py-6 border-b border-primary/15">
                <h2 className="font-mono text-[12px] uppercase tracking-[0.18em] text-gray-400">{t('product.author_section')}</h2>
              </div>
              {/* Набрано как аннотация, а не как отрывок. Правило по странице
                  простое: белый лист — это проза автора, и он тут один, у
                  отрывка. Биография — редакционный текст о человеке, поэтому
                  лежит прямо на тёплом фоне. Раньше лист шёл сразу за листом
                  отрывка, и два одинаковых блока подряд читались как повтор. */}
              <div className="bg-[#EFEBE3] px-8 py-14 md:px-16 md:py-24">
                <div className="mx-auto max-w-[40rem]">
                  <span aria-hidden className="mx-auto mb-10 block h-px w-16 bg-accent/50" />
                  <h3 className="font-serif text-3xl text-primary md:text-4xl">{book.author}</h3>
                  {book.story.authorBio.map((para, i) => (
                    <p
                      key={i}
                      className={
                        'font-serif text-[1.12rem] leading-[1.8] text-primary/80 md:text-[1.22rem] md:leading-[1.85] ' +
                        (i === 0 ? 'mt-7' : 'mt-6')
                      }
                    >
                      {para}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {/* Reviews */}
          {(book.story.reviews?.length ?? 0) > 0 ? (
            (() => {
              const reviews = book.story!.reviews!;
              const single = reviews.length === 1;
              return (
                <div className="border-b border-primary/15">
                  <div className="px-8 py-6 border-b border-primary/15">
                    <h2 className="font-mono text-[12px] uppercase tracking-[0.18em] text-gray-400">{t('product.reviews')}</h2>
                  </div>
                  {single ? (
                    <div className="p-8 md:p-16">
                      <div className="max-w-3xl mx-auto text-center">
                        <p className="text-2xl md:text-3xl font-serif italic leading-relaxed mb-6 text-primary">«{reviews[0].quote}»</p>
                        <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-gray-400">— {reviews[0].author}</p>
                      </div>
                    </div>
                  ) : (
                    <div className={`grid grid-cols-1 sm:grid-cols-2 ${reviews.length >= 3 ? 'xl:grid-cols-3' : ''}`}>
                      {reviews.map((review, i) => (
                        <div key={i} className="p-8 md:p-10 border-b sm:border-r border-primary/15 last:border-r-0">
                          <p className="font-serif text-[1.15rem] leading-[1.7] italic mb-6 text-primary/85">«{review.quote}»</p>
                          <p className="font-mono text-[12px] uppercase tracking-widest text-gray-400">— {review.author}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()
          ) : null}

          {/* Order note */}
          {book.story.orderNote ? (
            <div className="p-8 md:p-16 border-b border-primary/15 bg-[#F5F2EB]">
              <p className="text-sm text-gray-600 leading-relaxed max-w-2xl">{book.story.orderNote}</p>
            </div>
          ) : null}

        </div>
      ) : null}

      {relatedBooks.length > 0 ? (
        <div className="border-t border-primary/15">
           <div className="p-4 border-b border-primary/15 bg-accent text-primary">
              <h3 className="font-mono text-xs uppercase tracking-widest">{t('product.you_may_like')}</h3>
           </div>
           <div className="grid grid-cols-2 md:grid-cols-4 border-b border-primary/15">
              {relatedBooks.map(rb => (
                 <ProductCard key={rb.id} book={rb} />
              ))}
           </div>
        </div>
      ) : null}
    </div>
  );
};
