import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Mascots from "./Mascots";

describe("Mascots", () => {
  it("falls back to three flat faces when the browser has no WebGL", () => {
    render(<Mascots />);
    const fallback = screen.getByTestId("mascots-fallback");
    expect(fallback).toBeInTheDocument();
    ["Negative", "Neutral", "Positive"].forEach((label) => expect(fallback).toHaveTextContent(label));
  });
});
