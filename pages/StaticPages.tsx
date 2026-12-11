
import React from 'react';
import { Mail, Download, PenTool, BookOpen, Send, User, Clock, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useApp } from '../AppContext';
import { Link, useParams } from 'react-router-dom';
import { Prose } from '../components/Prose';
import { getAuthorShowcaseContent } from '../services/authorShowcase';
import { Reveal } from '../components/Reveal';
import { isFestive } from '../components/Festive';
import type { AboutLayoutSettings, NewsBlock } from '../types';
import { formatNewsDate } from '../utils/newsDate';

// --- Components ---
const SectionHeader: React.FC<{ title: string; subtitle?: string; bgClass?: string }> = ({ title, subtitle }) => (
  <div className="border-b border-primary/15 bg-white px-5 py-12 md:px-12 md:py-20">
    <h1 className="max-w-4xl break-words font-serif text-4xl leading-none tracking-tight md:text-6xl">{title}</h1>
    {subtitle && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-primary/60 md:text-xl">{subtitle}</p>}
  </div>
);

// --- Impressum Page ---
export const ImpressumPage: React.FC = () => {
    const { t } = useApp();
    const text = t('static.impressum.text') as string;
    
    return (
        <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
            <SectionHeader title={t('static.impressum.title')} bgClass="bg-[#0b1623]" />
            <div className="container mx-auto px-6 py-20 max-w-3xl">
                <div className="bg-white p-12 border border-primary shadow-sm">
                    <h2 className="font-mono text-xs uppercase tracking-widest text-gray-500 mb-8">{t('static.impressum.subtitle')}</h2>
                    <div className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-primary">
                        {text}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Terms (AGB) Page ---
export const TermsPage: React.FC = () => {
    const { t, language } = useApp();
    // Handling array of sections for German, simple text for others
    const sections = t('static.terms.sections') as any;
    const isArray = Array.isArray(sections);

    return (
        <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
            <SectionHeader title={t('static.terms.title')} subtitle={t('static.terms.subtitle')} bgClass="bg-[#1a2b42]" />
            
            <div className="container mx-auto px-6 py-20 max-w-4xl">
                {/* Language Warning for Non-DE */}
                {language !== 'de' && (
                    <div className="bg-amber-50 border-l-4 border-amber-500 p-6 mb-12">
                         <p className="font-mono text-sm text-amber-800">{t('static.terms.intro')}</p>
                         <p className="mt-2 text-xs text-amber-600">{t('static.terms.text')}</p>
                    </div>
                )}

                {isArray ? (
                    <div className="space-y-12">
                        {sections.map((section: any, idx: number) => (
                            <div key={idx} className="bg-white p-8 border border-gray-200">
                                <h3 className="text-xl font-serif mb-4 text-primary">{section.title}</h3>
                                <p className="text-gray-600 leading-relaxed font-light">{section.text}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white p-12 text-center text-gray-400 font-mono italic">
                        Switch to German (DE) to view full legal terms.
                    </div>
                )}
            </div>
        </div>
    );
};


// --- Privacy Policy Page ---
export const PrivacyPage: React.FC = () => {
    const { t } = useApp();
    
    // Dynamic Sections Handling
    const sections = t('static.privacy.sections') as any;
    const isArray = Array.isArray(sections);

    const scrollToSection = (id: string) => {
        const el = document.getElementById(id);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    return (
        <div className="bg-[#F5F2EB] text-primary pt-[58px] md:pt-[76px]">
            <SectionHeader title={t('static.privacy.title')} bgClass="bg-[#11223A]" />
            
            <div className="container mx-auto px-6 py-16 md:py-24">
                <div className="flex flex-col lg:flex-row gap-12 lg:gap-24">
                    
                    {/* LEFT: Sticky Navigation (Only if sections exist) */}
                    {isArray && (
                        <aside className="lg:w-1/4">
                            <div className="sticky top-[120px]">
                                <p className="font-mono text-xs uppercase tracking-widest text-gray-400 mb-6">{t('static.privacy.updated')}</p>
                                <nav className="space-y-4 border-l border-primary/20 pl-6">
                                    {sections.map((s: any, idx: number) => (
                                        <button 
                                            key={idx}
                                            onClick={() => scrollToSection(`section-${idx}`)}
                                            className="block text-sm font-bold uppercase tracking-wide text-left text-gray-500 hover:text-accent transition-colors truncate w-full"
                                            title={s.title}
                                        >
                                            {s.title.split(' ')[0]} {s.title.split(' ')[1]}...
                                        </button>
                                    ))}
                                </nav>
                            </div>
                        </aside>
                    )}

                    {/* RIGHT: Content */}
                    <div className={`lg:w-3/4 max-w-4xl ${!isArray ? 'mx-auto' : ''}`}>
                        <div className="mb-16">
                            <p className="text-2xl font-serif leading-relaxed">{t('static.privacy.intro')}</p>
                        </div>

                        {isArray ? (
                            <div className="space-y-16">
                                {sections.map((section: any, idx: number) => (
                                    <section key={idx} id={`section-${idx}`} className="scroll-mt-32">
                                        <h2 className="text-3xl font-serif mb-6 border-b border-primary pb-4">{section.title}</h2>
                                        <Prose text={section.text} className="text-lg leading-loose font-light" />
                                    </section>
                                ))}
                            </div>
                        ) : (
                             // Fallback for languages where sections structure might differ or failed
                            <div className="p-8 bg-white border border-red-200 text-red-500">
                                Content structure mismatch. Please verify translation files.
                            </div>
                        )}

                        <div className="mt-32 pt-16 border-t border-primary/20 text-center">
                            <p className="font-mono text-xs uppercase tracking-widest text-gray-400 mb-6">AM Publishing Berlin • Legal Department</p>
                            <a href="mailto:am.hybridpublishing@gmail.com" className="text-primary text-2xl md:text-3xl font-serif italic hover:text-accent transition-colors border-b-2 border-primary/20 hover:border-accent pb-2">
                                am.hybridpublishing@gmail.com
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Authors Page ---
export const AuthorsPage: React.FC = () => {
  const { t } = useApp();
  
  return (
    <div className="bg-bg pt-[58px] md:pt-[76px]">
      <SectionHeader 
        title={t('static.authors.title')} 
        subtitle={t('static.authors.subtitle')}
      />
      
      {/* Manifesto / Intro */}
      <section className="py-24 container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-20 items-start">
          <div className="md:col-span-7">
            <h2 className="text-4xl md:text-5xl font-serif text-primary mb-10 leading-[1.1]">
              {t('static.authors.what_we_publish')}
            </h2>
            <div className="space-y-8 text-gray-600 font-light text-lg leading-relaxed md:pr-12">
              <p className="first-letter:text-4xl first-letter:font-serif first-letter:mr-2 first-letter:float-left first-letter:text-primary">
                {t('static.authors.p1')}
              </p>
              <p>
                {t('static.authors.p2')}
              </p>
            </div>
          </div>
          
          <div className="md:col-span-5 grid grid-cols-1 gap-6">
            <div className="bg-white p-10 border border-gray-100 hover:border-primary/20 hover:shadow-xl transition-all duration-500 group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                <BookOpen size={80} className="text-primary" />
              </div>
              <h3 className="font-serif text-2xl mb-2 text-primary relative z-10">{t('static.authors.prose')}</h3>
              <p className="text-xs text-gray-500 uppercase tracking-widest relative z-10">{t('static.authors.prose_sub')}</p>
            </div>
            <div className="bg-primary text-white p-10 hover:shadow-xl transition-all duration-500 group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                <PenTool size={80} className="text-white" />
              </div>
              <h3 className="font-serif text-2xl mb-2 relative z-10">{t('static.authors.poetry')}</h3>
              <p className="text-xs text-white/60 uppercase tracking-widest relative z-10">{t('static.authors.poetry_sub')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Submission Process (Redesigned) */}
      <section className="bg-white py-24 border-t border-gray-100">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-6">
            <h2 className="text-3xl md:text-4xl font-serif text-primary">{t('static.authors.process_title')}</h2>
            <div className="h-[1px] flex-1 bg-gray-100 mx-8 hidden md:block"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-l border-t border-gray-100">
            {[1, 2, 3].map((num) => (
              <div key={num} className="relative p-12 bg-white border-r border-b border-gray-100 hover:bg-bg transition-colors group">
                <div className="flex justify-between items-start mb-6">
                   <span className="text-4xl font-serif text-accent/40 group-hover:text-accent transition-colors">0{num}</span>
                   {num === 2 && <Mail className="text-gray-300 group-hover:text-primary transition-colors" />}
                   {num === 3 && <Clock className="text-gray-300 group-hover:text-primary transition-colors" />}
                </div>
                <h3 className="text-xl font-serif text-primary mb-4 relative z-10">
                  {t(`static.authors.step${num}_t`)}
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed relative z-10 font-light">
                  {t(`static.authors.step${num}_d`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 container mx-auto px-4">
        <div className="bg-primary text-white px-8 py-20 md:px-20 md:py-24 text-center relative overflow-hidden isolate">
          {/* Animated Gradient Bg */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-[#162a47] z-[-1]"></div>
          
          <div className="relative z-10 max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-5xl font-serif mb-8">{t('static.authors.ready')}</h2>
            <p className="text-gray-300 mb-12 font-light text-lg">
              {t('static.authors.ready_sub')}
            </p>
            
            <a
              href={t('static.authors.form_url')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-4 bg-white text-primary px-10 py-5 uppercase tracking-[0.2em] text-xs font-bold hover:bg-accent hover:text-white transition-all duration-300 shadow-2xl hover:-translate-y-1"
            >
              <Send size={16} /> {t('static.authors.go_to_form')}
            </a>
            
            <p className="mt-10 text-[12px] text-gray-500 uppercase tracking-widest opacity-60">
              {t('static.authors.format_note')}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export const OurAuthorsPage: React.FC = () => {
  const { t, language, authors } = useApp();
  const authorShowcase = getAuthorShowcaseContent(language, t('static.our_authors.showcase_items'));
  const showcasedNames = new Set(
    authorShowcase.flatMap(item => [
      `${item.nameMain} ${item.nameAccent}`.toLowerCase(),
      item.nameMain.toLowerCase(),
      item.nameAccent.toLowerCase(),
    ]),
  );
  const catalogAuthors = authors.filter(author => !showcasedNames.has(author.toLowerCase()));

  return (
    <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
      <SectionHeader
        title={t('static.our_authors.title')}
        subtitle={t('static.our_authors.subtitle')}
        bgClass="bg-[#0b1623]"
      />

      <section>
        {authorShowcase.map((item, index) => (
          <article key={item.id} className="border-b border-primary/15">
            <div className={`grid grid-cols-1 lg:grid-cols-12 ${index % 2 === 1 ? 'lg:[&>*:first-child]:order-2 lg:[&>*:last-child]:order-1' : ''}`}>
              <div className="relative h-[420px] overflow-hidden bg-[#EBE6DB] sm:h-[520px] lg:col-span-5 lg:h-auto lg:min-h-[600px]">
                <img
                  src={item.imageUrl}
                  alt={`${item.nameMain} ${item.nameAccent}`}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  className="absolute inset-0 h-full w-full object-cover grayscale"
                  style={{ objectPosition: '50% 18%' }}
                />
              </div>
              <div className="flex flex-col justify-center px-5 py-12 md:px-12 md:py-16 lg:col-span-7 lg:px-20">
                <h2 className="break-words font-serif text-4xl leading-[1] text-primary md:text-6xl">{item.nameMain} {item.nameAccent}</h2>
                <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.16em] text-primary/65">{item.knownFor}</p>
                <p className="mt-8 max-w-[38rem] text-[17px] leading-relaxed text-primary/70 md:text-lg">{item.bio}</p>
              </div>
            </div>
          </article>
        ))}

        {catalogAuthors.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
            {catalogAuthors.map((author) => (
              <article key={author} className="border-b border-r border-primary/10 px-5 py-10 md:px-12">
                <h2 className="break-words font-serif text-3xl leading-[1] text-primary md:text-4xl">{author}</h2>
                <Link
                  to={`/catalog?author=${encodeURIComponent(author)}`}
                  className="mt-6 inline-flex items-center gap-3 font-mono text-[12px] uppercase tracking-[0.16em] text-primary/65 transition-colors hover:text-primary"
                >
                  {t('home.discover_author')} <BookOpen size={14} />
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

// --- About Page ---
type Milestone = { date: string; title: Record<'ru' | 'en' | 'de', string>; text: Record<'ru' | 'en' | 'de', string> };

// Вехи пути издательства: факты из новостей, афиши и App Store (приложение вышло 13 октября).
const MILESTONES: Milestone[] = [
  { date: '2026-05-03',
    title: { ru: 'Анонс первого тиража', en: 'First print run announced', de: 'Erste Auflage angekündigt' },
    text: { ru: 'Первое издание AM Publishing отправляется по всему миру небольшим, тщательно сделанным тиражом.', en: 'The first AM Publishing edition ships worldwide in a small, carefully produced run.', de: 'Die erste Ausgabe von AM Publishing geht in einer kleinen, sorgfältig produzierten Auflage in die ganze Welt.' } },
  { date: '2026-06-26',
    title: { ru: 'Первые четыре книги готовятся к печати', en: 'The first four books get ready for print', de: 'Die ersten vier Bücher werden druckfertig' },
    text: { ru: 'Мы всё ближе к отправке первых четырёх книг в типографию.', en: 'We are getting closer to sending the first four books to the printer.', de: 'Wir sind der Abgabe der ersten vier Bücher an die Druckerei ein gutes Stück näher gekommen.' } },
  { date: '2026-07-12',
    title: { ru: 'Первый литературный пикник', en: 'The first literary picnic', de: 'Das erste Literaturpicknick' },
    text: { ru: 'Первая встреча читателей, которую издательство провело в Берлине.', en: 'The first reader meet-up organised by the publisher took place in Berlin.', de: 'Das erste Lesertreffen des Verlags fand in Berlin statt.' } },
  { date: '2026-08-23',
    title: { ru: 'Второй литературный пикник', en: 'The second literary picnic', de: 'Das zweite Literaturpicknick' },
    text: { ru: 'Volkspark Friedrichshain: книжный чемодан, книгообмен, гриль и разговоры о прочитанном.', en: 'Volkspark Friedrichshain: a book trunk, a book swap, a grill and conversation about what we have read.', de: 'Volkspark Friedrichshain: Bücherkoffer, Bücher-Tausch, Grill und Gespräche über das Gelesene.' } },
  { date: '2026-10-13',
    title: { ru: 'Выходит приложение AM Publishing', en: 'The AM Publishing app is out', de: 'Die AM-Publishing-App erscheint' },
    text: { ru: 'Библиотека с отрывками, литературная мастерская, афиша событий и карта читателя теперь в App Store.', en: 'The library with excerpts, the literary workshop, the events calendar and the reader card are now in the App Store.', de: 'Bibliothek mit Leseproben, Literaturwerkstatt, Veranstaltungskalender und Leserkarte sind jetzt im App Store.' } },
];

const ABOUT_NUMBERS: Record<'ru' | 'en' | 'de', { journey: string; journeyLead: string; soon: string }> = {
  ru: { journey: 'Наш путь', journeyLead: 'Издательство родилось в Берлине в 2026 году. Вот как мы шли к первым книгам.', soon: 'скоро' },
  en: { journey: 'Our path', journeyLead: 'The publishing house was born in Berlin in 2026. This is how we got to our first books.', soon: 'soon' },
  de: { journey: 'Unser Weg', journeyLead: 'Der Verlag wurde 2026 in Berlin gegründet. So kamen wir zu den ersten Büchern.', soon: 'bald' },
};
const ABOUT_LOCALE: Record<string, string> = { ru: 'ru-RU', en: 'en-GB', de: 'de-DE' };

export const AboutPage: React.FC = () => {
  const { t, language, siteSettings, books } = useApp();
  const fallbackCopy: Record<string, Record<'ru' | 'en' | 'de', string>> = {
    eyebrow: { ru: 'Независимое издательство · Берлин', en: 'Independent publishing house · Berlin', de: 'Unabhängiger Verlag · Berlin' },
    quote: { ru: 'Книги, в которых форма становится частью смысла.', en: 'Books where form becomes part of the meaning.', de: 'Bücher, in denen Form zum Teil der Bedeutung wird.' },
    stat1_value: { ru: '300–1000+', en: '300–1000+', de: '300–1000+' },
    stat1_text: { ru: 'экземпляров в тираже', en: 'copies per edition', de: 'Exemplare pro Auflage' },
    stat2_value: { ru: '360°', en: '360°', de: '360°' },
    stat2_text: { ru: 'сопровождение проекта', en: 'project support', de: 'Projektbegleitung' },
    principles: { ru: 'Как мы работаем', en: 'How we work', de: 'Wie wir arbeiten' },
    principle1: { ru: 'Редакторская точность', en: 'Editorial precision', de: 'Redaktionelle Präzision' },
    principle2: { ru: 'Выразительный дизайн', en: 'Distinctive design', de: 'Eigenständiges Design' },
    principle3: { ru: 'Ответственное производство', en: 'Responsible production', de: 'Verantwortungsvolle Produktion' },
    cta_title: { ru: 'Есть идея для книги?', en: 'Have an idea for a book?', de: 'Eine Idee für ein Buch?' },
    cta_text: { ru: 'Расскажите о проекте — мы поможем найти точную форму, собрать команду и довести издание до читателя.', en: 'Tell us about your project. We will help shape it, assemble the right team and bring the publication to its readers.', de: 'Erzählen Sie uns von Ihrem Projekt. Wir helfen bei Form, Team und dem Weg zu den Leser:innen.' },
    cta_button: { ru: 'Обсудить проект', en: 'Discuss a project', de: 'Projekt besprechen' },
  };
  const copy = (key: string, fallbackKey: string) => {
    const translated = t(`static.about.${key}`) as string;
    return translated && translated !== `static.about.${key}` ? translated : fallbackCopy[fallbackKey][language];
  };
  const fallbackLayout: AboutLayoutSettings = {
    sections: [
      { id: 'hero', enabled: true }, { id: 'story', enabled: true }, { id: 'principles', enabled: true },
      { id: 'team', enabled: true }, { id: 'contact', enabled: true },
    ],
    heroImageUrl: '/images/about-hero.jpg',
    missionImageUrl: '/images/about-hero.jpg',
    missionImageSide: 'right',
    team: ['role1', 'role2', 'role3'].map(id => ({ id, imageUrl: '', enabled: true })),
  };
  const layout = siteSettings?.aboutLayout || fallbackLayout;
  const legacyMissionImage = t('static.about.mission_image') as string;
  const missionImage = layout.missionImageUrl || (legacyMissionImage !== 'static.about.mission_image' ? legacyMissionImage : '');
  const team = layout.team.filter(member => member.enabled);

  // Цифры и путь: берём из данных каталога и афиши, а не пишем руками.
  const nums = ABOUT_NUMBERS[language] ?? ABOUT_NUMBERS.en;
  const today = new Date().toISOString().slice(0, 10);
  const premiere = books.find(b => b.releaseDate && b.releaseDate >= today);
  const milestones: Milestone[] = [...MILESTONES];
  if (premiere) {
    milestones.push({
      date: premiere.releaseDate,
      title: { ru: `Премьера «${premiere.title}»`, en: `Premiere of “${premiere.title}”`, de: `Premiere von „${premiere.title}“` },
      text: { ru: `Книга автора ${premiere.author} выходит в свет. Предзаказ открыт.`, en: `The new book by ${premiere.author} comes out. Pre-orders are open.`, de: `Das neue Buch von ${premiere.author} erscheint. Vorbestellung offen.` },
    });
  }

  const sections: Record<string, React.ReactNode> = {
    hero: (() => {
      const fest = isFestive();
      return (
        <section className={`relative flex items-end overflow-hidden bg-primary text-white ${fest ? 'min-h-[460px] md:min-h-[560px]' : 'min-h-[620px] md:min-h-[720px]'}`}>
          {fest ? (
            <img src={`${import.meta.env.BASE_URL}images/winter/korovin-1894.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_45%]" fetchPriority="high" />
          ) : layout.heroImageUrl && (
            <img src={layout.heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" fetchPriority="high" />
          )}
          <div className={`absolute inset-0 ${fest ? 'bg-[linear-gradient(0deg,rgba(6,14,26,.92)_0%,rgba(6,14,26,.55)_45%,rgba(6,14,26,.15)_80%,rgba(6,14,26,.55)_100%)]' : 'bg-gradient-to-t from-primary via-primary/55 to-primary/10'}`} />
          <div className="container relative z-10 mx-auto px-5 pb-14 md:px-8 md:pb-20">
            <h1 className="max-w-5xl font-serif text-5xl leading-[0.95] tracking-tight sm:text-6xl md:text-8xl lg:text-[7rem]">{t('static.about.title')}</h1>
            <p className="mt-7 max-w-2xl text-base font-light leading-relaxed text-white/80 md:mt-9 md:text-xl">{t('static.about.subtitle')}</p>
          </div>
          {fest && <span aria-hidden="true" className="absolute right-5 top-5 font-mono text-[11px] uppercase tracking-[0.16em] text-white/85 md:right-8 md:top-6">К. Коровин · Зима · 1894</span>}
        </section>
      );
    })(),
    story: (
      <section className="bg-[#F5F2EB] py-20 md:py-32">
        <div className="container mx-auto px-5 md:px-8">
          <div className={`grid lg:grid-cols-12 gap-10 lg:gap-16 items-center ${layout.missionImageSide === 'left' ? '' : 'lg:[&>*:first-child]:order-2'}`}>
            <div className="lg:col-span-6">
              <h2 className="font-serif text-4xl md:text-6xl leading-[1.03] text-primary mb-8">{t('static.about.mission')}</h2>
              <p className="text-primary/75 leading-relaxed text-lg md:text-xl font-light mb-6 drop-cap">{t('static.about.p1')}</p>
              <p className="text-primary/65 leading-relaxed text-base md:text-lg font-light">{t('static.about.p2')}</p>
            </div>
            <div className="lg:col-span-6">
              {missionImage ? (
                <div className="aspect-[4/5] md:aspect-[5/4] overflow-hidden bg-primary/5">
                  <img src={missionImage} alt={t('static.about.mission') as string} loading="lazy" className="h-full w-full object-cover" />
                </div>
              ) : (
                <blockquote className="aspect-[4/5] md:aspect-[5/4] bg-primary text-white p-10 md:p-14 flex items-end font-serif text-3xl md:text-5xl leading-tight">
                  {copy('quote', 'quote')}
                </blockquote>
              )}
            </div>
          </div>
        </div>
      </section>
    ),
    journey: (
      <section className="bg-white py-20 md:py-28" aria-labelledby="about-journey-title">
        <div className="container mx-auto px-5 md:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-32">
                <h2 id="about-journey-title" className="font-serif text-5xl leading-[1] text-primary md:text-7xl">{nums.journey}</h2>
                <p className="mt-6 max-w-sm text-[17px] leading-relaxed text-primary/70">{nums.journeyLead}</p>
              </div>
            </div>
            <ol className="lg:col-span-8 border-t border-primary/15">
              {milestones.map(m => {
                const d = new Date(m.date);
                const upcoming = m.date > today;
                return (
                  <li key={m.date + m.title.en} className="border-b border-primary/15">
                    <Reveal className="grid grid-cols-[84px_1fr] gap-5 py-8 md:grid-cols-[140px_1fr] md:gap-10 md:py-11">
                      <div>
                        <span className={`block font-serif text-5xl leading-none md:text-7xl ${upcoming ? 'text-accent' : 'text-primary'}`}>{d.toLocaleDateString(ABOUT_LOCALE[language] ?? 'en-GB', { day: 'numeric' })}</span>
                        <span className="mt-2 block font-mono text-[12px] uppercase tracking-[0.12em] text-primary/65">{d.toLocaleDateString(ABOUT_LOCALE[language] ?? 'en-GB', { month: 'short' }).replace('.', '')}</span>
                      </div>
                      <div>
                        {upcoming && <span className="mb-3 inline-block bg-accent px-2.5 py-1 font-mono text-[12px] font-bold uppercase tracking-[0.16em] text-primary">{nums.soon}</span>}
                        <h3 className="font-serif text-2xl leading-tight text-primary md:text-4xl">{m.title[language] ?? m.title.en}</h3>
                        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-primary/70">{m.text[language] ?? m.text.en}</p>
                      </div>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>
    ),
    principles: (
      <section className="bg-white py-20 md:py-28 border-y border-primary/10">
        <div className="container mx-auto px-5 md:px-8">
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <h2 className="font-serif text-4xl md:text-6xl leading-tight text-primary">{copy('principles', 'principles')}</h2>
              <p className="mt-8 font-serif text-2xl md:text-3xl italic text-primary/70 leading-snug">“{copy('quote', 'quote')}”</p>
            </div>
            <div className="lg:col-span-7">
              <div className="grid sm:grid-cols-2 border-t border-l border-primary/15">
                {[
                  [copy('stat1_value', 'stat1_value'), copy('stat1_text', 'stat1_text')],
                  [copy('stat2_value', 'stat2_value'), copy('stat2_text', 'stat2_text')],
                ].map(([value, label]) => (
                  <div key={label} className="border-r border-b border-primary/15 p-7 md:p-10 min-h-40">
                    <strong className="block font-serif text-4xl md:text-5xl text-primary font-normal">{value}</strong>
                    <span className="block mt-4 font-mono text-[12px] uppercase tracking-[0.2em] text-primary/60">{label}</span>
                  </div>
                ))}
              </div>
              <div className="mt-10 grid sm:grid-cols-3 gap-4">
                {['principle1', 'principle2', 'principle3'].map((item, index) => (
                  <div key={item} className="flex sm:block gap-4 items-center border-t border-primary/15 pt-5">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent text-accent"><Check size={15} /></span>
                    <p className="sm:mt-5 font-serif text-xl text-primary">{copy(item, item)}</p>
                    <span className="hidden sm:block mt-3 font-mono text-[12px] text-primary/35">0{index + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    ),
    team: (
      <section className="bg-[#F5F2EB] py-20 md:py-28">
        <div className="container mx-auto px-5 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
            <div>
              <h2 className="font-serif text-4xl md:text-6xl text-primary">{t('static.about.team')}</h2>
            </div>
            <p className="max-w-sm text-primary/55 font-light leading-relaxed">{copy('quote', 'quote')}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-primary/15 border border-primary/15">
            {team.map((member, index) => (
              <article key={member.id} className="bg-white min-h-[360px] flex flex-col">
                {member.imageUrl ? (
                  <div className="aspect-[4/3] overflow-hidden bg-primary/5"><img src={member.imageUrl} alt={t(`static.about.${member.id}`) as string} loading="lazy" className="h-full w-full object-cover" /></div>
                ) : (
                  <div className="aspect-[4/3] bg-primary flex items-center justify-center text-white/15 font-serif text-8xl" aria-hidden="true">{String(index + 1).padStart(2, '0')}</div>
                )}
                <div className="p-7 md:p-9 mt-auto">
                  <h3 className="font-serif text-2xl md:text-3xl text-primary">{t(`static.about.${member.id}`)}</h3>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    ),
    contact: (
      <section className="bg-primary text-white py-20 md:py-28">
        <div className="container mx-auto px-5 md:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-12">
          <div className="max-w-3xl">
            <h2 className="font-serif text-4xl md:text-7xl leading-[1.02]">{copy('cta_title', 'cta_title')}</h2>
            <p className="mt-7 text-white/60 text-lg leading-relaxed max-w-2xl">{copy('cta_text', 'cta_text')}</p>
          </div>
          <Link to="/services" className="min-h-12 inline-flex items-center justify-center gap-4 border border-white/30 px-7 py-4 font-mono text-[12px] uppercase tracking-[0.2em] hover:bg-white hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors">
            {copy('cta_button', 'cta_button')} <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    ),
  };

  return (
    <div className="bg-white pt-[58px] md:pt-[76px] overflow-x-clip">
      {!layout.sections.some(section => section.id === 'hero' && section.enabled) && <h1 className="sr-only">{t('static.about.title')}</h1>}
      {layout.sections.filter(section => section.enabled).flatMap(section => (section.id === 'story' ? ['story', 'journey'] : [section.id])).map(id => <React.Fragment key={id}>{sections[id]}</React.Fragment>)}
    </div>
  );
};

// --- Media Page ---
export const MediaPage: React.FC = () => {
  const { t, news, language } = useApp();

  return (
    <div className="bg-bg pt-[58px] md:pt-[76px]">
      <SectionHeader
        title={t('static.media.title')}
        subtitle={t('static.media.subtitle')}
      />
      <div className="container mx-auto px-4 py-16 md:py-24">
        <div className="max-w-4xl mx-auto">
          {news.length > 0 ? (
            <ul className="divide-y divide-primary/15 border-y border-primary/15">
              {news.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/news/${item.id}`}
                    className="group flex gap-4 py-5 md:gap-8 md:py-8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.imageAlt || ''} loading="lazy" className="h-24 w-24 shrink-0 border border-primary/10 object-cover md:h-auto md:w-60 md:aspect-[4/3]" />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <time dateTime={item.date} className="font-mono text-[12px] uppercase tracking-[0.18em] text-accent">{formatNewsDate(item.date, language)}</time>
                      <h2 className="mt-1.5 line-clamp-4 font-serif text-[1.2rem] leading-snug text-primary break-words transition-colors group-hover:text-accent md:line-clamp-none md:text-3xl md:leading-tight">{item.title}</h2>
                      {item.preview ? <p className="mt-2 hidden line-clamp-3 text-[16px] md:block leading-relaxed text-primary/70">{item.preview}</p> : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center text-gray-400 font-mono uppercase tracking-widest py-24">
              {t('static.media.empty')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const NewsBlocks: React.FC<{ blocks: NewsBlock[] }> = ({ blocks }) => (
  <div className="space-y-6 font-serif text-lg md:text-xl leading-relaxed text-primary/90">
    {blocks.map(block => {
      if (block.type === 'heading') return <h2 key={block.id} className="pt-4 text-3xl md:text-4xl leading-tight text-primary">{block.content}</h2>;
      if (block.type === 'quote') return <blockquote key={block.id} className="border-l-2 border-accent py-1 pl-5 text-2xl italic leading-relaxed text-primary">{block.content}</blockquote>;
      if (block.type === 'image') return block.content ? <figure key={block.id}><img src={block.content} alt={block.caption || ''} className="w-full border border-primary/10" />{block.caption ? <figcaption className="mt-2 font-mono text-[12px] uppercase tracking-widest text-gray-500">{block.caption}</figcaption> : null}</figure> : null;
      return <Prose key={block.id} text={block.content} />;
    })}
  </div>
);

// --- News / Journal Detail Page ---
export const NewsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { news, language } = useApp();
  const item = news.find(n => n.id === id);

  const L = {
    ru: { back: 'Все встречи', notFound: 'Материал не найден' },
    en: { back: 'All meetups', notFound: 'Article not found' },
    de: { back: 'Alle Treffen', notFound: 'Beitrag nicht gefunden' },
  }[language] ?? { back: 'Back to home', notFound: 'Article not found' };

  if (!item) {
    return (
      <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px] min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-gray-500 mb-6">404</p>
        <h1 className="font-serif text-3xl md:text-4xl text-primary mb-8">{L.notFound}</h1>
        <Link to="/media" className="inline-flex items-center gap-2 border border-primary px-8 py-3 uppercase text-xs font-bold tracking-widest hover:bg-primary hover:text-white transition-colors">
          <ArrowLeft size={16} /> {L.back}
        </Link>
      </div>
    );
  }

  const body = (item.body && item.body.trim()) ? item.body : item.preview;

  return (
    <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
      <article className="container mx-auto px-6 py-16 md:py-24 max-w-3xl">
        <Link to="/media" className="inline-flex min-h-[44px] items-center gap-2 font-mono text-xs uppercase tracking-widest text-gray-500 hover:text-accent transition-colors mb-6">
          <ArrowLeft size={14} /> {L.back}
        </Link>
        <time
          dateTime={item.date}
          className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-4"
        >
          {formatNewsDate(item.date, language)}
        </time>
        <h1 className="font-serif text-4xl md:text-6xl leading-[1.05] text-primary mb-10 break-words">{item.title}</h1>
        {item.imageUrl ? (
          <figure className="mb-10">
            <img src={item.imageUrl} alt={item.imageAlt || item.title} className="aspect-[16/9] w-full border border-primary/10 object-cover" />
            {item.imageAlt ? <figcaption className="mt-2 font-mono text-[12px] uppercase tracking-widest text-gray-500">{item.imageAlt}</figcaption> : null}
          </figure>
        ) : null}
        {item.blocks?.length ? <NewsBlocks blocks={item.blocks} /> : <Prose text={body} className="font-serif text-lg md:text-xl leading-[1.65] text-primary/90" />}
      </article>
    </div>
  );
};
