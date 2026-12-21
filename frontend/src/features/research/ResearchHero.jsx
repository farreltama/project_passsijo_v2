import { useT } from '../../i18n/index.js';
import { RESEARCH_MESSAGES } from './messages.js';

const BASE = import.meta.env.BASE_URL;

/** The banner of Riset (FigCraft s25): the title and one line on the lavender surface, with the reading illustration on the right from 768px (decorative: empty alt). */
export function ResearchHero() {
  const t = useT(RESEARCH_MESSAGES);
  return (
    <section aria-labelledby="riset-title" className="relative isolate mt-2 overflow-hidden rounded-[36px] bg-surface-lavender">
      <div className="relative z-10 flex min-h-[200px] flex-col justify-center px-6 py-8 sm:px-12 md:max-w-[58%] lg:min-h-[280px] lg:py-0">
        <h1 id="riset-title" className="text-page font-bold text-ink">{t('title')}</h1>
        <p className="mt-1 text-body text-ink-2">{t('lead')}</p>
      </div>
      <img
        src={`${BASE}assets/illustrations/riset-hero.webp`}
        alt=""
        width={1440}
        height={840}
        className="pointer-events-none absolute bottom-0 right-0 hidden h-full w-auto max-w-[42%] object-contain object-right-bottom md:block"
      />
    </section>
  );
}
