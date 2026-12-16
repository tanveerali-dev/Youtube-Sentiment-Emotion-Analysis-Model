import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

vi.mock("./services/api", async (original) => {
  const data = await import("./testData"); // imported inside the factory because vi.mock is hoisted
  return {
    ...(await original()),
    analyzeVideo: vi.fn().mockResolvedValue(data.videoResponse),
    modelMetrics: vi.fn().mockResolvedValue(data.metricsResponse),
    modelInfo: vi.fn().mockResolvedValue(data.infoResponse),
  };
});

describe("App", () => {
  it("keeps the analysis when you visit the performance page and come back", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText(/youtube video link/i), "https://youtu.be/dQw4w9WgXcQ");
    await user.click(screen.getByRole("button", { name: /analyze comments/i }));
    expect(await screen.findByTestId("verdict")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /model performance/i }));
    expect(await screen.findByRole("heading", { name: "How well does it work?" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Analyze" }));
    expect(screen.getByTestId("verdict")).toHaveTextContent("Mostly positive");
  });
});
