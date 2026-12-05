import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CourseCard from "pages/corper/CourseCard.jsx";

const base = { id: "c1", title: "Tailoring", lessonCount: 4, freeLessonCount: 4, paidLessonCount: 0 };
const show = (c) => render(<MemoryRouter><CourseCard course={c} /></MemoryRouter>);

describe("course fee on cards", () => {
  it("shows the fee of a paid Post-Camp course", () => {
    show({ ...base, courseType: "post_camp", isPaid: true, price: "15000.00" });
    expect(screen.getByText("₦15,000")).toBeTruthy();
  });
  it("shows Free for a free Post-Camp course", () => {
    show({ ...base, courseType: "post_camp", isPaid: false, price: "0.00" });
    expect(screen.getByText("Free")).toBeTruthy();
  });
  it("In-Camp cards keep per-lesson wording and no course fee badge", () => {
    show({ ...base, courseType: "in_camp", freeLessonCount: 3, paidLessonCount: 1 });
    expect(screen.getByText(/3 free · 1 premium/)).toBeTruthy();
    expect(screen.queryByText("Free")).toBeNull();
  });
});
