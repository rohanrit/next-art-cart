import Link from "next/link";

type DashboardPaginationProps = {
  basePath: string;
  page: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  params?: Record<string, string | undefined>;
};

const buttonClass =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-[12px] font-semibold transition";
const activeClass = "border-indigo-600 bg-indigo-600 text-white";
const idleClass = "border-slate-300 bg-white text-slate-700 hover:bg-slate-50";
const disabledClass = "border-slate-200 bg-slate-100 text-slate-400";

function pageWindow(page: number, totalPages: number) {
  return [...new Set([1, totalPages, page - 1, page, page + 1])]
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);
}

export function DashboardPagination({
  basePath,
  page,
  totalPages,
  totalCount,
  pageSize,
  params = {},
}: DashboardPaginationProps) {
  if (totalPages <= 1) return null;

  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const pages = pageWindow(currentPage, totalPages);
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalCount);

  function hrefFor(target: number) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) query.set(key, value);
    }
    if (target > 1) query.set("page", String(target));
    const qs = query.toString();
    return `${basePath}${qs ? `?${qs}` : ""}`;
  }

  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <p className="m-0 text-[12px] font-medium text-slate-600">
        Showing {start}–{end} of {totalCount}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        {currentPage > 1 ? (
          <Link className={`${buttonClass} ${idleClass}`} href={hrefFor(currentPage - 1)} rel="prev">
            Previous
          </Link>
        ) : (
          <span className={`${buttonClass} ${disabledClass}`} aria-disabled="true">
            Previous
          </span>
        )}
        {pages.map((pageNumber, index) => {
          const previous = pages[index - 1];
          const hasGap = previous ? pageNumber - previous > 1 : false;
          return (
            <span key={pageNumber} className="contents">
              {hasGap ? <span className="px-1 text-[12px] text-slate-500">…</span> : null}
              <Link
                className={`${buttonClass} ${pageNumber === currentPage ? activeClass : idleClass}`}
                href={hrefFor(pageNumber)}
                aria-current={pageNumber === currentPage ? "page" : undefined}
                aria-label={`Page ${pageNumber}`}
              >
                {pageNumber}
              </Link>
            </span>
          );
        })}
        {currentPage < totalPages ? (
          <Link className={`${buttonClass} ${idleClass}`} href={hrefFor(currentPage + 1)} rel="next">
            Next
          </Link>
        ) : (
          <span className={`${buttonClass} ${disabledClass}`} aria-disabled="true">
            Next
          </span>
        )}
      </div>
    </nav>
  );
}
