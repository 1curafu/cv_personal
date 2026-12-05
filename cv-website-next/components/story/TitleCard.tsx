import type { Dict } from '@/i18n'

/**
 * The first screen: "Every site starts ugly." Static for now; the story (phase 5)
 * reveals it line by line and scrubs it away on scroll.
 */
export default function TitleCard({ t }: { t: Dict }) {
  return (
    <section className="relative grid min-h-dvh place-items-center px-[6vw] text-center">
      <div>
        <p className="mb-5 text-[11px] font-extrabold uppercase tracking-[0.26em] text-acc sm:mb-7 sm:text-xs">{t.ttl.k}</p>
        <h1 className="m-0 font-display text-[clamp(50px,8.6vw,160px)] font-medium leading-[0.88] tracking-[-0.035em] text-ink">
          <span className="block px-[0.12em] pt-[0.03em] pb-[0.1em]">{t.ttl.l1}</span>
          <span className="block px-[0.12em] pt-[0.03em] pb-[0.1em]">
            {t.ttl.l2}
            <span className="font-['Times_New_Roman',Times,serif] text-[0.78em] font-bold tracking-normal text-acc underline decoration-[0.04em] underline-offset-[0.12em]">
              {t.ttl.ugly}
            </span>
            .
          </span>
        </h1>
        <p className="mt-8 text-sm text-ink-2 sm:text-[15px]">{t.ttl.sub}</p>
      </div>
      <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-[13vh] w-[1.5px] bg-linear-to-b from-acc to-transparent" />
    </section>
  )
}
