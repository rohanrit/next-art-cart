const NAV_ITEMS = Array.from({ length: 7 });
const STAT_CARDS = Array.from({ length: 3 });
const TABLE_ROWS = Array.from({ length: 6 });
const SIDE_LIST_ROWS = Array.from({ length: 5 });

const sk = "skeleton-shimmer block rounded bg-slate-250";
const skDark = "skeleton-shimmer skeleton-shimmer-dark block rounded bg-white/10";

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-dashboard-bg" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading workspace…</span>
      <aside className="fixed inset-y-0 left-0 z-3 flex w-61 flex-col border-r border-dashboard-border bg-dashboard-sidebar px-4 py-6 text-white shadow-side-drawer max-tablet:static max-tablet:w-auto max-tablet:border-r-0 max-tablet:border-b max-tablet:border-line max-tablet:px-4.5 max-tablet:py-3.5" aria-hidden="true">
        <div className="flex items-center gap-2.5 px-2.5">
          <span className={`${skDark} h-8.5 w-8.5 rounded-11`} />
          <span className={`${skDark} h-4.25 w-28 rounded-md`} />
        </div>
        <div className="mt-8 grid gap-1.5">
          {NAV_ITEMS.map((_, index) => (
            <span key={index} className={`${skDark} h-9.5 w-full rounded-9`} />
          ))}
        </div>
      </aside>

      <main className="min-h-screen bg-dashboard-bg pb-12.5 ml-61 max-tablet:ml-0 max-tablet:pb-8.75">
        <header className="sticky top-0 z-2 flex min-h-19 items-center justify-end gap-2 border-b border-dashboard-border bg-white px-8.5 shadow-card-sm max-tablet:min-h-14.5 max-tablet:px-4.5" aria-hidden="true">
          <span className={`${sk} h-9.5 w-29.5 rounded-10`} />
          <span className={`${sk} h-9.5 w-33.5 rounded-10`} />
          <span className={`${sk} h-9.5 w-9.5 rounded-10`} />
          <div className="flex items-center gap-2.25 py-1.25">
            <span className={`${sk} h-8.5 w-8.5 rounded-full`} />
            <span className="grid gap-1.5">
              <span className={`${sk} h-2.5 w-23`} />
              <span className={`${sk} h-2.25 w-31`} />
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-310 px-8.5 pt-7.5 max-tablet:px-4.5" aria-hidden="true">
          <div className="mb-6 flex items-start justify-between gap-5 max-mobile:flex-col max-mobile:items-stretch">
            <div className="grid gap-2.5">
              <span className={`${sk} h-7.5 w-55 rounded-md`} />
              <span className={`${sk} h-3.25 w-80 max-w-full`} />
            </div>
            <span className={`${sk} h-9.5 w-32 rounded-10`} />
          </div>

          <div className="mb-6 grid grid-cols-3 gap-3.5 max-mobile:grid-cols-1">
            {STAT_CARDS.map((_, index) => (
              <div key={index} className="rounded-13 border border-dashboard-border border-t-3 border-t-indigo-600 bg-white p-4.75 shadow-card [&:nth-child(2)]:border-t-cyan-600 [&:nth-child(3)]:border-t-green-600">
                <span className={`${sk} h-3 w-21.5`} />
                <span className={`${sk} mt-3.5 h-7.5 w-[54%] rounded-md`} />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(280px,.8fr)] gap-4 max-mobile:grid-cols-1">
            <div className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card">
              <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25">
                <span className={`${sk} h-3.5 w-35`} />
                <span className={`${sk} h-2.75 w-14`} />
              </div>
              <div className="grid gap-3 px-4.75 py-4.5">
                {TABLE_ROWS.map((_, index) => (
                  <span key={index} className={`${sk} h-3.5 w-full`} />
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card">
              <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-slate-100 px-4.75 py-4.25">
                <span className={`${sk} h-3.5 w-30`} />
              </div>
              <div className="grid gap-3.5 px-4.75 py-4.5">
                {SIDE_LIST_ROWS.map((_, index) => (
                  <span key={index} className={`${sk} h-3 w-full`} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
