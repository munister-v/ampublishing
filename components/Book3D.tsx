import React from 'react';

/**
 * Книга в объёме: обложка, обрез и тень на полке, всё на CSS. Стоит вполоборота, как книги
 * первого экрана, а под курсором поворачивается лицом (стили .book3d в index.css).
 */
export const Book3D: React.FC<{ src?: string; alt: string; dim?: boolean; eager?: boolean; className?: string }> = ({ src, alt, dim, eager, className = '' }) => (
  <span className={`book3d ${className}`} data-dim={dim || undefined}>
    <span aria-hidden="true" className="book3d-shade" />
    <span className="book3d-body">
      <span aria-hidden="true" className="book3d-back" />
      <span aria-hidden="true" className="book3d-pages" />
      <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} className="book3d-front" />
      <span aria-hidden="true" className="book3d-hinge" />
    </span>
  </span>
);
