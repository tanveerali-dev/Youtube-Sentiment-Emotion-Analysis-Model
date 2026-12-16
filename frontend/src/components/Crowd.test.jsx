import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Crowd, { decorativeItems, rowsFor } from "./Crowd";

describe("Crowd", () => {
  it("draws one dot per comment and describes the counts", () => {
    const items = [{ label: "Negative", id: 1 }, { label: "Positive", id: 2 }, { label: "Positive", id: 3 }];
    render(<Crowd items={items} />);
    expect(screen.getAllByTestId("crowd")[0].querySelectorAll("circle")).toHaveLength(3);
    expect(screen.getByRole("img", { name: "3 comments: 1 negative, 0 neutral, 2 positive" })).toBeInTheDocument();
  });
  it("is hidden from assistive technology when decorative", () => {
    render(<Crowd items={decorativeItems(20)} decorative />);
    expect(screen.getByTestId("crowd")).toHaveAttribute("aria-hidden", "true");
  });
  it("keeps rows between 5 and 14", () => {
    expect(rowsFor(3)).toBe(5);
    expect(rowsFor(500)).toBe(14);
  });
});
