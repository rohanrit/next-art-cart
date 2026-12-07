const NAV_ITEMS = Array.from({ length: 7 });
const STAT_CARDS = Array.from({ length: 3 });
const TABLE_ROWS = Array.from({ length: 6 });
const SIDE_LIST_ROWS = Array.from({ length: 5 });

export function DashboardSkeleton() {
  return (
    <div className="dashboard-layout" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading workspace…</span>
      <aside className="dashboard-sidebar" aria-hidden="true">
        <div className="flex items-center gap-[10px] px-[10px]">
          <span className="skeleton-block skeleton-dark h-[34px] w-[34px] rounded-[11px]" />
          <span className="skeleton-block skeleton-dark h-[17px] w-[112px] rounded-md" />
        </div>
        <div className="mt-8 grid gap-[6px]">
          {NAV_ITEMS.map((_, index) => (
            <span key={index} className="skeleton-block skeleton-dark h-[38px] w-full rounded-[9px]" />
          ))}
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar gap-[8px]" aria-hidden="true">
          <span className="skeleton-block h-[38px] w-[118px] rounded-[10px]" />
          <span className="skeleton-block h-[38px] w-[134px] rounded-[10px]" />
          <span className="skeleton-block h-[38px] w-[38px] rounded-[10px]" />
          <div className="flex items-center gap-[9px] py-[5px]">
            <span className="skeleton-block h-[34px] w-[34px] rounded-full" />
            <span className="grid gap-[6px]">
              <span className="skeleton-block h-[10px] w-[92px] rounded" />
              <span className="skeleton-block h-[9px] w-[124px] rounded" />
            </span>
          </div>
        </header>

        <div className="dashboard-content" aria-hidden="true">
          <div className="page-heading">
            <div className="grid gap-[10px]">
              <span className="skeleton-block h-[30px] w-[220px] rounded-md" />
              <span className="skeleton-block h-[13px] w-[320px] max-w-full rounded" />
            </div>
            <span className="skeleton-block h-[38px] w-[128px] rounded-[10px]" />
          </div>

          <div className="stats-grid">
            {STAT_CARDS.map((_, index) => (
              <div key={index} className="stat-card">
                <span className="skeleton-block h-[12px] w-[86px] rounded" />
                <span className="skeleton-block mt-[14px] h-[30px] w-[54%] rounded-md" />
              </div>
            ))}
          </div>

          <div className="dashboard-grid">
            <div className="panel">
              <div className="panel-heading">
                <span className="skeleton-block h-[14px] w-[140px] rounded" />
                <span className="skeleton-block h-[11px] w-[56px] rounded" />
              </div>
              <div className="panel-body grid gap-[12px]">
                {TABLE_ROWS.map((_, index) => (
                  <span key={index} className="skeleton-block h-[14px] w-full rounded" />
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-heading">
                <span className="skeleton-block h-[14px] w-[120px] rounded" />
              </div>
              <div className="panel-body grid gap-[14px]">
                {SIDE_LIST_ROWS.map((_, index) => (
                  <span key={index} className="skeleton-block h-[12px] w-full rounded" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
