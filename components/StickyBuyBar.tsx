import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink } from 'lucide-react';

/**
 * Кнопка покупки на телефоне остаётся под рукой, когда основной блок покупки
 * уехал за экран. Пока блок виден, панели нет: второй такой же кнопки рядом
 * не нужно.
 */
export const StickyBuyBar: React.FC<{
  targetId: string;
  href: string;
  label: string;
  price: string;
  onClick: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}> = ({ targetId, href, label, price, onClick }) => {
  const [pastTarget, setPastTarget] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => {
      // Блок остался выше экрана: его уже пролистали.
      setPastTarget(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [targetId]);

  // У подвала панель убираем, чтобы она не закрывала его ссылки.
  useEffect(() => {
    const footer = document.querySelector('footer');
    if (!footer || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    io.observe(footer);
    return () => io.disconnect();
  }, []);

  const show = pastTarget && !footerVisible;

  // В портале: у страницы есть анимированный предок с transform, из-за него
  // fixed считался бы от него, а не от окна.
  return createPortal(
    <div
      aria-hidden={!show}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-primary/10 bg-[#FBF9F4] px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] transition-transform duration-300 lg:hidden ${show ? 'translate-y-0' : 'translate-y-full'}`}
    >
      <div className="flex items-center gap-4">
        {price ? <span className="min-w-0 truncate font-serif text-[1.5rem] font-semibold leading-none text-primary">{price}</span> : null}
        <a
          href={href}
          onClick={onClick}
          tabIndex={show ? 0 : -1}
          className={`btn btn-dark ${price ? 'ml-auto shrink-0' : 'w-full'}`}
        >
          {label}
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      </div>
    </div>,
    document.body
  );
};
