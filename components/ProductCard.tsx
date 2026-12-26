import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, AlertCircle } from 'lucide-react';
import { Book } from '../types';
import { useApp } from '../AppContext';
import { Book3D } from './Book3D';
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
      <article className="plate group relative flex w-full flex-col overflow-hidden bg-white md:flex-row md:items-center">
        <Link
          to={getBookPath(book)}
          onClick={handleCardClick}
          className="pressable flex min-w-0 flex-1 items-center gap-5 p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent md:gap-8 md:p-6"
        >
          <div style={{ ['--rx' as string]: '14px' }} className="rx relative flex w-[112px] shrink-0 items-center justify-center self-stretch bg-[#EFEAE0] px-4 py-5 md:w-[148px] md:self-auto md:px-6">
            <img
              src={book.coverUrl}
              alt={book.title}
              loading="lazy"
              decoding="async"
              className={`block h-auto w-full rounded-[2px] shadow-[0_14px_20px_-10px_rgba(14,23,38,.5),0_2px_5px_rgba(14,23,38,.16)] transition-transform duration-[700ms] ease-out group-hover:-translate-y-1 ${isSoldOut ? 'opacity-50' : ''}`}
            />
            {book.isPreorder && (
              <span className="absolute left-2 top-2 rounded-full bg-accent px-2.5 py-1 text-[13px] font-semibold text-primary">
                {t('common.preorder_badge')}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 py-1">
            <h3 className="font-serif text-[1.6rem] leading-[1.06] text-primary transition-colors [text-wrap:balance] group-hover:text-[#86611F] md:text-[2rem]">{book.title}</h3>
            <p className="mt-1.5 text-[14.5px] text-primary/65">{book.author}</p>
            {priceLabel ? <p className={`mt-3 ${hasLocalPrice ? 'font-serif text-[1.45rem] font-semibold leading-none' : 'text-[14px] text-primary/60'}`}>
              {priceLabel}
            </p> : null}
            <p className="mt-3 line-clamp-2 max-w-2xl text-[14.5px] leading-relaxed text-primary/70">
              {book.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-primary/60">
              {mainVariant && <span>{formatLabel(mainVariant.format, language)}</span>}
              {mainVariant?.isbn && <span className="hidden sm:inline">{mainVariant.isbn}</span>}
              <span className="hidden sm:inline">{book.details.year}</span>
            </div>
          </div>
        </Link>

        {shopifyLink && (
          <div className="px-4 pb-4 md:p-6 md:pl-0">
            <a href={shopifyLink.url} onClick={handleShopClick} aria-label={`${actionLabel}: ${book.title}`} className="btn btn-sm btn-line w-full md:w-auto">
              {actionLabel}
            </a>
          </div>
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
        <div className="shelf">
          <Book3D src={book.coverUrl} alt={book.title} dim={isSoldOut} />
          <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-col items-start gap-2">
            {book.isPreorder && (
              <span className="rounded-full bg-accent px-3 py-1 font-mono text-[14px] text-primary">{t('common.preorder_badge')}</span>
            )}
            {book.badges.includes('bestseller') && (
              <span className="rounded-full bg-white/90 px-3 py-1 font-mono text-[14px] text-primary">{t('common.badge_hit')}</span>
            )}
          </div>
          {isSoldOut && (
            <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 font-mono text-[14px] text-white">{t('common.sold_out')}</span>
          )}
        </div>

        <div className="flex flex-1 flex-col pt-5">
          <h3 className="font-serif text-[1.6rem] leading-[1.08] [text-wrap:balance]">{book.title}</h3>
          <p className="mt-1.5 truncate text-[14.5px] text-primary/65">{book.author}</p>
          {isLowStock ? (
            <span className="mt-2 flex items-center gap-1 font-mono text-[14px] text-red-700">
              <AlertCircle size={11} aria-hidden="true" />
              {t('common.last_stock', { count: book.stock })}
            </span>
          ) : null}
        </div>
      </Link>

      <div className="mt-4 flex min-h-[40px] items-center justify-between gap-3">
        {hasLocalPrice && priceLabel ? (
          <span className="font-serif text-[1.45rem] font-semibold leading-none">
            {book.oldPrice ? <span className="mr-2 text-base text-primary/40 line-through">{book.oldPrice.toFixed(2)}</span> : null}
            {priceLabel}
          </span>
        ) : <span />}
        {shopifyLink ? (
          <a href={shopifyLink.url} onClick={handleShopClick} aria-label={`${actionLabel}: ${book.title}`} className="btn btn-sm btn-line">
            {book.isPreorder ? t('common.preorder_badge') : t('product.buy_short')}
          </a>
        ) : null}
      </div>
    </article>
  );
};
