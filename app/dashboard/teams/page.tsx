import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { DashboardLoader } from "@/components/dashboard-loader";
import { DashboardPagination } from "@/components/dashboard-pagination";
import { DateFilter } from "@/components/dashboard-date-filter";
import { DASHBOARD_PAGE_SIZE, pageCount, pageRange, parsePageParam } from "@/lib/pagination";
import { requireStaff } from "@/lib/auth";
import { TeamManager } from "./team-manager";

export const instant = false;

type TeamsSearchParams = { filter?: string; q?: string; page?: string; date_from?: string; date_to?: string };

type TeamsPageProps = {
  searchParams: Promise<TeamsSearchParams>;
};

const FILTERS = [
  { key: null, label: "All", title: "All team members" },
  { key: "active", label: "Active", title: "Active team members" },
  { key: "inactive", label: "Inactive", title: "Inactive team members" },
] as const;

function teamsHref(filter?: string | null, q?: string, page?: number, dateFrom?: string, dateTo?: string) {
  const params = new URLSearchParams();
  if (filter) params.set("filter", filter);
  if (q) params.set("q", q);
  if (dateFrom) params.set("date_from", dateFrom);
  if (dateTo) params.set("date_to", dateTo);
  if (page && page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/dashboard/teams${qs ? `?${qs}` : ""}`;
}

export default async function TeamsPage({ searchParams }: TeamsPageProps) {
  const params = await searchParams;
  const filter = params.filter === "active" || params.filter === "inactive" ? params.filter : null;
  const search = (params.q ?? "")
    .trim()
    .replace(/[%(),]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const requestedPage = parsePageParam(params.page);
  const dateFrom = params.date_from;
  const dateTo = params.date_to;

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
        <div>
          <div className="flex items-start gap-2">
            <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center shrink-0">
              <Users size={24} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
            </div>
            <div>
              <h2 className="font-heading text-2xl font-semibold text-primary-700">Teams</h2>
              <p className="text-sm text-gray-700">View and manage team member access.</p>
            </div>
          </div>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => {
            const active = filter === item.key;
            return (
              <Link
                key={item.label}
                href={teamsHref(item.key, search, undefined, dateFrom, dateTo)}
                title={item.title}
                aria-current={active ? "page" : undefined}
                className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition ${
                  active ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-400 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <DateFilter defaultFrom={dateFrom} defaultTo={dateTo} />
        <form className="flex items-center gap-2 max-[680px]:w-full" action="/dashboard/teams" method="get">
          {filter ? <input type="hidden" name="filter" value={filter} /> : null}
          {dateFrom ? <input type="hidden" name="date_from" value={dateFrom} /> : null}
          {dateTo ? <input type="hidden" name="date_to" value={dateTo} /> : null}
          <input
            className="min-h-[42px] min-w-0 flex-1 max-w-[260px] rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a] max-[680px]:max-w-none"
            type="text"
            name="q"
            defaultValue={search}
            placeholder="Search member or email"
            aria-label="Search team members"
          />
          <button
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-[9px] border border-[#b8c4d4] bg-white px-4 text-[13px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
            type="submit"
          >
            Search
          </button>
          {search ? (
            <Link
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-[9px] border border-line bg-white px-4 text-[13px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
              href={teamsHref(filter, undefined, undefined, dateFrom, dateTo)}
            >
              Clear
            </Link>
          ) : null}
        </form>
      </div>
      <Suspense
        key={`teams|${filter ?? ""}|${search}|${requestedPage}|${dateFrom ?? ""}|${dateTo ?? ""}`}
        fallback={<DashboardLoader label="Updating team members" />}
      >
        <TeamsList filter={filter} search={search} requestedPage={requestedPage} dateFrom={dateFrom} dateTo={dateTo} />
      </Suspense>
    </>
  );
}

async function TeamsList({
  filter,
  search,
  requestedPage,
  dateFrom,
  dateTo,
}: {
  filter: "active" | "inactive" | null;
  search: string;
  requestedPage: number;
  dateFrom?: string;
  dateTo?: string;
}) {
  const { from, to } = pageRange(requestedPage);
  const { supabase } = await requireStaff();

  let query = supabase
    .from("profiles")
    .select("id,email,full_name,is_active,created_at,user_roles(role)", { count: "exact" });

  if (filter === "active") query = query.eq("is_active", true);
  if (filter === "inactive") query = query.eq("is_active", false);

  if (search) {
    query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
  }

  if (dateFrom) {
    query = query.gte("created_at", dateFrom);
  }
  if (dateTo) {
    query = query.lte("created_at", dateTo);
  }

  query = query.order("full_name", { ascending: true }).range(from, to);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`Could not load team members: ${error.message}`);
  }

  const totalCount = count ?? 0;
  const totalPages = pageCount(totalCount);
  if (requestedPage > totalPages && totalCount > 0) {
    redirect(teamsHref(filter, search, totalPages, dateFrom, dateTo));
  }

  return (
    <>
      <TeamManager
        members={(data ?? []) as never}
        hasFilters={Boolean(filter || search || dateFrom || dateTo)}
      />
      <DashboardPagination
        basePath="/dashboard/teams"
        page={requestedPage}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={DASHBOARD_PAGE_SIZE}
        params={{ filter: filter ?? undefined, q: search || undefined, date_from: dateFrom, date_to: dateTo }}
      />
    </>
  );
}
