import { SECTIONS } from './sections'

/** One section, with `?section=<id>`, or all of them. */
export function Styleguide() {
  const wanted = new URLSearchParams(window.location.search).get('section')
  const shown = SECTIONS.filter(section => !wanted || section.id === wanted)

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Where the traffic lights are */}
      <div data-tauri-drag-region className="h-title-bar shrink-0" />
      <main className="min-h-0 flex-1 space-y-12 overflow-y-auto px-8 pb-8">
        <nav className="flex flex-wrap gap-4 text-sm">
          <a href="/" className="text-muted-foreground">
            ← The app
          </a>
          {SECTIONS.map(section => (
            <a
              key={section.id}
              data-section={section.id}
              href={`?section=${section.id}`}
              className={
                section.id === wanted ? 'font-medium' : 'text-muted-foreground'
              }
            >
              {section.title}
            </a>
          ))}
        </nav>
        {shown.map(({ id, title, Component }) => (
          <section key={id} className="space-y-4">
            <h1 className="text-lg font-semibold">{title}</h1>
            <Component alone={Boolean(wanted)} />
          </section>
        ))}
      </main>
    </div>
  )
}
