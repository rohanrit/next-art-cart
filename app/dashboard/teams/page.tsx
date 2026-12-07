import { redirect } from "next/navigation";
import { DashboardPagination } from "@/components/dashboard-pagination";
import { DASHBOARD_PAGE_SIZE, pageCount, pageRange, parsePageParam } from "@/lib/pagination";
import { requireStaff } from "@/lib/auth";
import { TeamManager } from "./team-manager";

export const instant = false;

type TeamsPageProps = {
  searchParams: Promise<{ page?: string }>;
};

function teamsHref(page?: number) {
  return page && page > 1 ? `/dashboard/teams?page=${page}` : "/dashboard/teams";
}

export default async function TeamsPage({ searchParams }: TeamsPageProps) {
  const params = await searchParams;
  const requestedPage = parsePageParam(params.page);
  const { from, to } = pageRange(requestedPage);
  const { supabase } = await requireStaff();
  const { data, error, count } = await supabase
    .from("profiles")
    .select("id,email,full_name,is_active,user_roles(role)", { count: "exact" })
    .order("full_name", { ascending: true })
    .range(from, to);
  if (error) throw new Error(`Could not load team members: ${error.message}`);

  const totalCount = count ?? 0;
  const totalPages = pageCount(totalCount);
  if (requestedPage > totalPages && totalCount > 0) {
    redirect(teamsHref(totalPages));
  }

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch"><div><h1>Teams</h1><p>View and manage team member access.</p></div></div>
      <TeamManager members={(data ?? []) as never} totalCount={totalCount} />
      <DashboardPagination
        basePath="/dashboard/teams"
        page={requestedPage}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={DASHBOARD_PAGE_SIZE}
      />
    </>
  );
}
