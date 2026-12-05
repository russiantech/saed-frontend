import { describe, expect, it } from "vitest";
import { renderHook, act } from "@testing-library/react";
import usePaged from "hooks/usePaged.js";
import { labelTable } from "lib/stackTables.js";

describe("usePaged", () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);

  it("slices the list and reports API-shaped pagination", () => {
    const { result } = renderHook(() => usePaged(items, 10));
    expect(result.current.items).toHaveLength(10);
    expect(result.current.pagination).toEqual({ page: 1, pageSize: 10, total: 25, totalPages: 3 });
    act(() => result.current.setPage(3));
    expect(result.current.items).toEqual([21, 22, 23, 24, 25]);
  });

  it("copes with null and clamps the page when the list shrinks", () => {
    const { result, rerender } = renderHook(({ list }) => usePaged(list, 10), { initialProps: { list: items } });
    act(() => result.current.setPage(3));
    rerender({ list: items.slice(0, 5) });
    expect(result.current.pagination.page).toBe(1);
    rerender({ list: null });
    expect(result.current.items).toEqual([]);
    expect(result.current.pagination.totalPages).toBe(1);
  });
});

describe("labelTable", () => {
  it("copies header text onto every cell, honouring colspan", () => {
    document.body.innerHTML = `<table class="tr-table"><thead><tr><th>Name</th><th colspan="2">Dates</th><th aria-label="Actions"></th></tr></thead>
      <tbody><tr><td>A</td><td>1</td><td>2</td><td>x</td></tr></tbody></table>`;
    labelTable(document.querySelector("table"));
    const cells = [...document.querySelectorAll("td")].map((c) => c.getAttribute("data-label"));
    expect(cells).toEqual(["Name", "Dates", "Dates", "Actions"]);
  });
});
