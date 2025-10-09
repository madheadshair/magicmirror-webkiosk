import BrandLogo from '@/components/BrandLogo';

export default function KioskChrome({
  children,
  quickActions,
  statusRight,
}: {
  children: React.ReactNode
  quickActions?: React.ReactNode
  statusRight?: React.ReactNode
}) {
  return (
    <div className="h-screen w-screen grid grid-rows-[64px_1fr_40px]">
      <header className="flex items-center justify-between px-4 border-b bg-white/80 backdrop-blur">
        <BrandLogo />
        <div className="flex items-center gap-3 text-sm">
          {statusRight}
          <span>
            Status:{' '}
            <span className="font-medium text-brand-primary">Online</span>
          </span>
        </div>
      </header>

      <main className="grid grid-cols-[280px_1fr]">
        <aside className="border-r p-4 space-y-2">
          <Section title="Navigation">
            <ul className="space-y-1 text-sm">
              <li className="font-medium">Home</li>
              <li className="opacity-60">Products</li>
              <li className="opacity-60">Leads</li>
              <li className="opacity-60">Loyalty</li>
              <li className="opacity-60">Settings</li>
            </ul>
          </Section>

          <Section title="Quick Actions">
            <div className="grid grid-cols-2 gap-2 text-xs mb-2">
              <button className="rounded-xl border px-3 py-2 hover:bg-brand-primary/5"
                onClick={() => document.documentElement.requestFullscreen().catch(()=>{})}>
                Fullscreen
              </button>
              <button className="rounded-xl border px-3 py-2 hover:bg-brand-primary/5"
                onClick={() => location.reload()}>
                Refresh
              </button>
            </div>
            {quickActions}
          </Section>
        </aside>

        <section className="p-4 overflow-hidden">{children}</section>
      </main>

      <footer className="flex items-center justify-center text-xs border-t bg-white/70">
        © {new Date().getFullYear()} MadHeads • Be Happy!!
      </footer>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold tracking-wide text-brand-dark/70 uppercase">{title}</h3>
      {children}
    </div>
  )
}
