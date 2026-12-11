import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, AlertCircle } from 'lucide-react';
import { Book } from '../types';
import { useApp } from '../AppContext';
import { FadeImage } from './FadeImage';
import { analytics } from '../services/analytics';
import { formatLabel } from '../utils/formatLabel';
import { getShopifyPurchaseLink } from '../utils/purchaseLinks';
import { getBookPath } from '../utils/bookRoutes';
import { getPrimaryBookVariant } from '../utils/bookVariants';

interface ProductCardProps {
  book: Book;
  featured?: boolean;
  viewMode?: 'grid' | 'list';
}

export const ProductCard: React.FC<ProductCardProps> = ({ book, viewMode = 'grid' }) => {
  const { region, t, language, checkAgeGate } = useApp();
  const mainVariant = getPrimaryBookVariant(book, language);
  const shopifyLink = getShopifyPurchaseLink(book);
  const canBuyInShop = Boolean(shopifyLink);
  const isSoldOut = !canBuyInShop && book.stock === 0 && !book.isPreorder;
  const isLowStock = !canBuyInShop && book.stock > 0 && book.stock < 5;
  const hasLocalPrice = book.price > 0;
  const actionLabel = book.isPreorder ? t('product.preorder_in_shop') : t('product.buy_in_shop');

  const handleCardClick = () => analytics.viewItem(book);

  const handleShopClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!shopifyLink) return;
    analytics.shopifyBuyClick(book.id, shopifyLink.url, viewMode === 'list' ? 'catalog_list' : 'catalog_grid');

    if (book.badges.includes('18+')) {
      event.preventDefault();
      checkAgeGate(book, () => window.location.assign(shopifyLink.url));
    }
  };

  const priceLabel = hasLocalPrice
    ? `${book.price.toFixed(2)} ${region.currency}`
    : canBuyInShop
      ? ''
      : t('product.price_on_request');

  if (viewMode === 'list') {
    return (
      <article className="group relative w-full bg-white border-b border-primary hover:bg-gray-50 transition-colors">
        <Link
          to={getBookPath(book)}
          onClick={handleCardClick}
          className="flex items-stretch min-h-[180px] pressable focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent"
        >
          <div className="w-[120px] md:w-[150px] flex-shrink-0 border-r border-primary relative overflow-hidden bg-[#F5F2EB]">
            <FadeImage
              src={book.coverUrl}
              alt={book.title}
              className={`w-full h-full object-cover transition-all duration-[700ms] ${isSoldOut ? 'opacity-50 saturate-50' : 'saturate-100 group-hover:saturate-110'}`}
            />
            {book.isPreorder && (
              <span className="absolute top-2 left-2 bg-accent text-white px-2 py-1 text-[12px] font-bold uppercase tracking-widest">
                {t('common.preorder_badge')}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 p-5 md:p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-2">
                <div className="min-w-0">
                  <h3 className="text-2xl font-serif text-primary group-hover:text-accent transition-colors">{book.title}</h3>
                  <p className="font-mono text-xs text-gray-500 uppercase tracking-wider">{book.author}</p>
                </div>
                {priceLabel ? <span className={`shrink-0 ${hasLocalPrice ? 'font-serif text-xl' : 'font-mono text-[12px] uppercase tracking-wider text-primary/60'}`}>
                  {priceLabel}
                </span> : null}
              </div>
              <p className="text-sm text-gray-600 line-clamp-2 max-w-2xl font-light leading-relaxed mt-2">
                {book.description}
              </p>
            </div>

            <div className="flex gap-4 text-[12px] uppercase text-gray-500 font-mono mt-4">
              {mainVariant && <span>{formatLabel(mainVariant.format, language)}</span>}
              {mainVariant?.isbn && <span className="hidden sm:inline">| {mainVariant.isbn}</span>}
              <span className="hidden sm:inline">{mainVariant ? '| ' : ''}{book.details.year}</span>
            </div>
          </div>
        </Link>

        {shopifyLink && (
          <a
            href={shopifyLink.url}
            onClick={handleShopClick}
            aria-label={`${actionLabel}: ${book.title}`}
            className="flex min-h-[48px] w-full items-center gap-2 border-t border-primary/10 px-5 py-3 font-mono text-[12px] uppercase tracking-[0.16em] text-primary/60 transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent"
          >
            {actionLabel}
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        )}
      </article>
    );
  }

  return (
    <article className="group relative flex h-full w-full flex-col">
      <Link
        to={getBookPath(book)}
        onClick={handleCardClick}
        className="pressable flex flex-1 flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        <div className="relative flex aspect-[4/5] items-end justify-center bg-[#EBE6DB] px-[14%] pb-[10%] pt-[12%] transition-colors duration-500 group-hover:bg-[#E5DFD2]">
          <div className="relative aspect-[2/3] h-full max-w-full transition-transform duration-700 ease-out group-hover:-translate-y-1.5">
            <FadeImage
              src={book.coverUrl}
              alt={book.title}
              className={`h-full w-full object-cover shadow-[0_26px_36px_-22px_rgba(14,23,38,.7),0_2px_6px_-2px_rgba(14,23,38,.2)] ${isSoldOut ? 'opacity-50 saturate-50' : ''}`}
            />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-[linear-gradient(90deg,rgba(0,0,0,.28),rgba(255,255,255,.14)_50%,rgba(0,0,0,0))]" />
          </div>
          <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-col items-start gap-2">
            {book.isPreorder && (
              <span className="rounded-full bg-accent px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-primary">{t('common.preorder_badge')}</span>
            )}
            {book.badges.includes('bestseller') && (
              <span className="rounded-full bg-white/90 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-primary">{t('common.badge_hit')}</span>
            )}
          </div>
          {isSoldOut && (
            <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-white">{t('common.sold_out')}</span>
          )}
        </div>

        <div className="flex flex-1 flex-col pt-5">
          <h3 className="font-serif text-[1.5rem] leading-[1.1]">{book.title}</h3>
          <p className="mt-1.5 truncate font-mono text-[11.5px] uppercase tracking-[0.14em] text-primary/60">{book.author}</p>
          <div className="mt-auto flex items-baseline justify-between gap-4 pt-4">
            {hasLocalPrice && priceLabel ? (
              <span className="font-serif text-xl leading-none">
                {book.oldPrice ? <span className="mr-2 text-base text-primary/40 line-through">{book.oldPrice.toFixed(2)}</span> : null}
                {priceLabel}
              </span>
            ) : <span />}
            {isLowStock ? (
              <span className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-red-700">
                <AlertCircle size={11} aria-hidden="true" />
                {t('common.last_stock', { count: book.stock })}
              </span>
            ) : null}
          </div>
        </div>
      </Link>

      {shopifyLink && (
        <a
          href={shopifyLink.url}
          onClick={handleShopClick}
          aria-label={`${actionLabel}: ${book.title}`}
          className="mt-2 inline-flex min-h-[44px] items-center gap-2 self-start text-[12px] font-semibold uppercase tracking-[0.14em] text-primary/70 transition-all duration-300 hover:text-primary lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="border-b border-primary/25 pb-0.5">{actionLabel}</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      )}
    </article>
  );
};
