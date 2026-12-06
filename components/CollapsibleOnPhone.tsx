import React, { useState } from 'react';

/**
 * На телефоне длинный текст сворачивается до первого экрана с кнопкой
 * «Читать дальше». Текст остаётся в разметке целиком (поисковику и чтению
 * с экрана достаётся весь), на широком экране ограничения нет.
 */
export const CollapsibleOnPhone: React.FC<{
  children: React.ReactNode;
  more: string;
  less: string;
  /** Высота свёрнутого блока на телефоне. */
  collapsedClass?: string;
}> = ({ children, more, less, collapsedClass = 'max-h-[34rem]' }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <div className={open ? '' : `${collapsedClass} overflow-hidden lg:max-h-none lg:overflow-visible`}>{children}</div>
      {!open && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-14 h-24 bg-gradient-to-t from-white to-transparent lg:hidden" />
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
        className="mt-4 flex min-h-[48px] w-full items-center justify-center border border-primary bg-white font-mono text-[12px] font-bold uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
      >
        {open ? less : more}
      </button>
    </div>
  );
};
