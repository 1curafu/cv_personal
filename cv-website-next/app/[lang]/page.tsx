import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import Hud from '@/components/story/Hud'
import ReplayButton from '@/components/story/ReplayButton'
import SheetPages from '@/components/story/SheetPages'
import TitleCard from '@/components/story/TitleCard'
import Desk from '@/components/desk/Desk'
import DeskItems from '@/components/desk/DeskItems'
import { renderPanels } from '@/components/desk/panels'
import { plain } from '@/components/ui/Rich'
import { projects } from '@/content/cv'
import { getDictionary, isLocale } from '@/i18n'
import '@/components/desk/desk.css'

/** The atelier: the title card, the story of the page growing up, then the desk (SPEC 1). */
export default async function Page({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const t = await getDictionary(lang)
  const pno = Object.fromEntries(Object.entries(t.pno).map(([k, v]) => [k, plain(v)])) as typeof t.pno
  return (
    <>
      <Header lang={lang} t={t} extra={<ReplayButton label={t.tip.story} />} />
      <main>
        <Desk
          lang={lang}
          slugs={projects.map(p => p.slug)}
          labels={{
            label: t.desk.label,
            sections: t.desk.sections,
            zoom: t.desk.zoom,
            zin: t.desk.zin,
            zout: t.desk.zout,
            drag: t.cur.drag,
            page: t.cur.page,
            close: t.close,
            nav: t.nav,
            pno,
            eras: t.eras,
          }}
          items={<DeskItems t={t} />}
          sheet={<SheetPages t={t} />}
          title={<TitleCard t={t} />}
          hud={<Hud t={t} />}
          panels={renderPanels(t, lang)}
        />
      </main>
    </>
  )
}
