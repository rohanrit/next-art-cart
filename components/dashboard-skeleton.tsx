const NAV_ITEMS = Array.from({ length: 7 });
const STAT_CARDS = Array.from({ length: 3 });
const TABLE_ROWS = Array.from({ length: 6 });
const SIDE_LIST_ROWS = Array.from({ length: 5 });

const sk = "skeleton-shimmer block rounded bg-[#dce3ee]";
const skDark = "skeleton-shimmer skeleton-shimmer-dark block rounded bg-white/10";

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-dashboard-bg" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading workspace…</span>
      <aside className="fixed inset-y-0 left-0 z-[3] flex w-[244px] flex-col border-r border-[var(--dashboard-border)] bg-dashboard-sidebar px-4 py-6 text-white shadow-[8px_0_24px_rgba(15,23,42,.08)] max-[900px]:static max-[900px]:w-auto max-[900px]:border-r-0 max-[900px]:border-b max-[900px]:border-line max-[900px]:px-[18px] max-[900px]:py-[14px]" aria-hidden="true">
        <div className="flex items-center gap-[10px] px-[10px]">
          <span className={`${skDark} h-[34px] w-[34px] rounded-[11px]`} />
          <span className={`${skDark} h-[17px] w-[112px] rounded-md`} />
        </div>
        <div className="mt-8 grid gap-[6px]">
          {NAV_ITEMS.map((_, index) => (
            <span key={index} className={`${skDark} h-[38px] w-full rounded-[9px]`} />
          ))}
        </div>
      </aside>

      <main className="min-h-screen bg-dashboard-bg pb-[50px] ml-[244px] max-[900px]:ml-0 max-[900px]:pb-[35px]">
        <header className="sticky top-0 z-[2] flex min-h-[76px] items-center justify-end gap-2 border-b border-dashboard-border bg-white px-[34px] shadow-[0_4px_18px_rgba(15,23,42,.07)] max-[900px]:min-h-[58px] max-[900px]:px-[18px]" aria-hidden="true">
          <span className={`${sk} h-[38px] w-[118px] rounded-[10px]`} />
          <span className={`${sk} h-[38px] w-[134px] rounded-[10px]`} />
          <span className={`${sk} h-[38px] w-[38px] rounded-[10px]`} />
          <div className="flex items-center gap-[9px] py-[5px]">
            <span className={`${sk} h-[34px] w-[34px] rounded-full`} />
            <span className="grid gap-[6px]">
              <span className={`${sk} h-[10px] w-[92px]`} />
              <span className={`${sk} h-[9px] w-[124px]`} />
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-[1240px] px-[34px] pt-[30px] max-[900px]:px-[18px]" aria-hidden="true">
          <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
            <div className="grid gap-[10px]">
              <span className={`${sk} h-[30px] w-[220px] rounded-md`} />
              <span className={`${sk} h-[13px] w-[320px] max-w-full`} />
            </div>
            <span className={`${sk} h-[38px] w-[128px] rounded-[10px]`} />
          </div>

          <div className="mb-6 grid grid-cols-3 gap-[14px] max-[680px]:grid-cols-1">
            {STAT_CARDS.map((_, index) => (
              <div key={index} className="rounded-[13px] border border-dashboard-border border-t-[3px] border-t-[#4f46e5] bg-white p-[19px] shadow-[0_8px_24px_rgba(15,23,42,.07)] [&:nth-child(2)]:border-t-[#0891b2] [&:nth-child(3)]:border-t-[#059669]">
                <span className={`${sk} h-[12px] w-[86px]`} />
                <span className={`${sk} mt-[14px] h-[30px] w-[54%] rounded-md`} />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(280px,.8fr)] gap-4 max-[680px]:grid-cols-1">
            <div className="overflow-hidden rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]">
              <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-[#f1f5f9] px-[19px] py-[17px]">
                <span className={`${sk} h-[14px] w-[140px]`} />
                <span className={`${sk} h-[11px] w-[56px]`} />
              </div>
              <div className="grid gap-[12px] px-[19px] py-[18px]">
                {TABLE_ROWS.map((_, index) => (
                  <span key={index} className={`${sk} h-[14px] w-full`} />
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]">
              <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-[#f1f5f9] px-[19px] py-[17px]">
                <span className={`${sk} h-[14px] w-[120px]`} />
              </div>
              <div className="grid gap-[14px] px-[19px] py-[18px]">
                {SIDE_LIST_ROWS.map((_, index) => (
                  <span key={index} className={`${sk} h-[12px] w-full`} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
