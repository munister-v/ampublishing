import React, { useEffect, useState } from 'react';
import { Mail, Check, Copy, ArrowRight, FileText, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHead } from '../components/PageHead';
import { useApp } from '../AppContext';
import { analytics } from '../services/analytics';
import type { ServiceItem } from '../types';

/** mailto: со смысловой темой письма (шаблон задаётся в админке). */
const buildMailto = (email: string, subjectTemplate: string, serviceTitle: string) => {
  const subject = (subjectTemplate || '{service}').replace('{service}', serviceTitle);
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
};

const ServiceBlock: React.FC<{
  item: ServiceItem;
  index: number;
  email: string;
  subjectTemplate: string;
  ctaLabel: string;
  formLabel: string;
}> = ({ item, index, email, subjectTemplate, ctaLabel, formLabel }) => (
  <article id={item.id} className="plate scroll-mt-24 grid grid-cols-1 overflow-hidden bg-white md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
    {/* Левая колонка: номер + название */}
    <div className="flex flex-col justify-between gap-8 bg-[#FBF9F4] p-7 lg:p-12">
      <div>
        <span className="mb-5 block font-serif text-[2.4rem] leading-none text-[#8A6A36] [font-variant-numeric:lining-nums]">{index + 1}</span>
        <h2 className="font-serif text-3xl lg:text-4xl leading-tight">{item.title}</h2>
        {item.summary ? (
          <p className="mt-4 text-gray-600 leading-relaxed">{item.summary}</p>
        ) : null}
      </div>
      {item.priceNote ? (
        <p className="border-t border-primary/12 pt-5 text-[15px] font-semibold leading-snug text-primary">
          {item.priceNote}
        </p>
      ) : null}
    </div>

    {/* Правая колонка: что входит */}
    <div className="p-8 lg:p-12 flex flex-col gap-8">
      {item.includes.filter(Boolean).length ? (
        <ul className="space-y-4">
          {item.includes.filter(Boolean).map((line, i) => (
            <li key={i} className="flex items-start gap-4">
              <span className="mt-[9px] h-[7px] w-[7px] shrink-0 rounded-full bg-accent" />
              <span className="text-[17px] leading-relaxed">{line}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {item.note ? (
        <p className="text-sm text-gray-500 italic border-l-2 border-primary/20 pl-4">{item.note}</p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-3">
        <a
          href={buildMailto(email, subjectTemplate, item.title)}
          onClick={() => analytics.serviceEnquiryClick(item.id, item.title)}
          className="btn btn-sm btn-dark"
        >
          {ctaLabel}
        </a>
        <Link
          to={`/services/order?service=${encodeURIComponent(item.id)}`}
          onClick={() => analytics.serviceEnquiryClick(item.id, item.title)}
          className="print-hide inline-flex items-center gap-2 px-4 py-3 text-[14px] text-gray-500 hover:text-primary transition-colors"
          title="Заполнить форму вместо письма"
        >
          <FileText size={13} /> {formLabel}
        </Link>
      </div>
    </div>
  </article>
);

export const ServicesPage: React.FC = () => {
  const { services, isLoadingData, language, t } = useApp();
  const [copied, setCopied] = useState(false);
  // При печати раскрываем все вопросы — свёрнутый аккордеон на бумаге бесполезен.
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const before = () => setPrinting(true);
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);

  useEffect(() => {
    if (services) analytics.viewServices(language);
  }, [services, language]);

  // Разметка для поиска: перечень услуг + блок вопросов и ответов.
  useEffect(() => {
    if (!services) return;
    const enabled = (services.items || []).filter(item => item.enabled !== false);
    const faq = (services.faq || []).filter(item => item.question && item.answer);

    const write = (id: string, value: unknown) => {
      let script = document.head.querySelector<HTMLScriptElement>(`script#${id}`);
      if (!script) {
        script = document.createElement('script');
        script.id = id;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(value);
    };

    write('services-jsonld', {
      '@context': 'https://schema.org',
      '@type': 'OfferCatalog',
      name: services.title,
      description: services.subtitle,
      itemListElement: enabled.map((item, index) => ({
        '@type': 'Offer',
        position: index + 1,
        itemOffered: {
          '@type': 'Service',
          name: item.title,
          description: [item.summary, ...item.includes].filter(Boolean).join('. '),
          provider: { '@type': 'Organization', name: 'AM Publishing' },
        },
      })),
    });

    if (faq.length) {
      write('services-faq-jsonld', {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faq.map(item => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      });
    }

    return () => {
      document.head.querySelector('script#services-jsonld')?.remove();
      document.head.querySelector('script#services-faq-jsonld')?.remove();
    };
  }, [services]);

  const copyEmail = async () => {
    if (!services?.contactEmail) return;
    try {
      await navigator.clipboard.writeText(services.contactEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard недоступен — пользователь всё равно видит адрес */
    }
  };

  if (!services) {
    return (
      <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px] min-h-[60vh] flex items-center justify-center">
        <p className="font-mono text-[14px] text-gray-400">
          {isLoadingData ? '…' : ''}
        </p>
      </div>
    );
  }

  const items = (services.items || []).filter(item => item.enabled !== false);
  const checklist = (services.orderChecklist || []).filter(Boolean);

  return (
    <div className="print-page bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
      <PageHead title={services.title} subtitle={services.subtitle || undefined} scene="desk-night" className="print-invert" />

      <div className="container mx-auto px-6 py-16 md:py-24 max-w-5xl space-y-12">
        {services.intro ? (
          <p className="font-serif text-xl md:text-2xl leading-relaxed max-w-3xl">{services.intro}</p>
        ) : null}

        <div className="space-y-8">
          {items.map((item, index) => (
            <ServiceBlock
              key={item.id}
              item={item}
              index={index}
              email={services.contactEmail}
              subjectTemplate={services.emailSubject}
              ctaLabel={services.ctaLabel}
              formLabel={t('services.form_link')}
            />
          ))}
        </div>

        {/* ЧАСТЫЕ ВОПРОСЫ */}
        {services.faq?.filter(item => item.question && item.answer).length ? (
          <section className="plate bg-white">
            <h2 className="p-7 pb-0 font-serif text-[2.2rem] leading-none lg:p-12 lg:pb-0 lg:text-[2.8rem]">{services.faqTitle}</h2>
            <div className="divide-y divide-primary/10 mt-6">
              {services.faq.filter(item => item.question && item.answer).map(item => (
                <details key={item.id} open={printing} className="group p-8 lg:px-12">
                  <summary className="flex items-start justify-between gap-6 cursor-pointer list-none">
                    <span className="font-serif text-xl leading-snug">{item.question}</span>
                    <span className="mt-1 font-mono text-lg shrink-0 transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-4 text-[17px] leading-relaxed text-gray-600 max-w-3xl">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {/* КАК ЗАКАЗАТЬ */}
        <section className="print-invert plate grid grid-cols-1 overflow-hidden bg-primary text-white lg:grid-cols-2">
          <div className="p-8 lg:p-14 border-b lg:border-b-0 lg:border-r border-white/15">
            <span className="eyebrow eyebrow-light mb-7">
              {services.orderTitle}
            </span>
            {services.orderIntro ? (
              <p className="font-serif text-2xl leading-snug mb-8">{services.orderIntro}</p>
            ) : null}

            {checklist.length ? (
              <ol className="space-y-4">
                {checklist.map((line, i) => (
                  <li key={i} className="flex items-start gap-4 text-gray-200">
                    <span className="w-6 shrink-0 font-serif text-[1.5rem] leading-[1.1] text-accent [font-variant-numeric:lining-nums]">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{line}</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>

          <div className="p-8 lg:p-14 flex flex-col justify-center gap-6 bg-white/5">
            <Mail size={28} className="text-accent" />
            <a
              href={`mailto:${services.contactEmail}`}
              className="font-serif text-3xl md:text-4xl break-all hover:text-accent transition-colors"
            >
              {services.contactEmail}
            </a>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => window.print()}
                className="print-hide btn btn-sm btn-ghost"
              >
                <Printer size={14} /> {t('services.print')}
              </button>
              <a
                href={`mailto:${services.contactEmail}`}
                className="btn btn-sm bg-accent text-primary hover:bg-white"
              >
                {services.ctaLabel}
              </a>
              <Link
                to="/services/order"
                className="btn btn-sm btn-ghost"
              >
                <FileText size={14} /> {t('services.form_link')}
              </Link>
              <button
                onClick={copyEmail}
                className="btn btn-sm btn-ghost"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'OK' : 'Copy'}
              </button>
            </div>
            {services.outro ? (
              <p className="text-sm text-gray-300 border-t border-white/15 pt-6">{services.outro}</p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
};
