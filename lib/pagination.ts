export const DASHBOARD_PAGE_SIZE = 20;

export function parsePageParam(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number(raw);
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

export function pageRange(page: number, pageSize = DASHBOARD_PAGE_SIZE) {
  const from = (page - 1) * pageSize;
  return { from, to: from + pageSize - 1 };
}

export function pageCount(totalCount: number, pageSize = DASHBOARD_PAGE_SIZE) {
  return Math.max(1, Math.ceil(totalCount / pageSize));
}
