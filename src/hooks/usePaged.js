import { useEffect, useMemo, useState } from "react";

/**
 * Client-side paging for lists the API returns in one go (camps, streams, proposals, trainers…).
 * Returns the current slice plus a `pagination` object shaped like the API's, ready for <Pagination />.
 * Resets to page 1 when the list shrinks below the current page (e.g. after filtering).
 */
export default function usePaged(items, pageSize = 10) {
  const [page, setPage] = useState(1);
  const list = useMemo(() => items || [], [items]);
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);
  const current = Math.min(page, totalPages);
  const slice = useMemo(() => list.slice((current - 1) * pageSize, current * pageSize), [list, current, pageSize]);
  return { items: slice, pagination: { page: current, pageSize, total: list.length, totalPages }, setPage, resetPage: () => setPage(1) };
}
