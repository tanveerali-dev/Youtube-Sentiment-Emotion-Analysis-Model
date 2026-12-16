import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ModelPerformance from "./ModelPerformance";
import { infoResponse, metricsResponse } from "../testData";
import * as api from "../services/api";

vi.mock("../services/api", async (original) => ({ ...(await original()), modelMetrics: vi.fn(), modelInfo: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  api.modelMetrics.mockResolvedValue(metricsResponse);
  api.modelInfo.mockResolvedValue(infoResponse);
});

describe("ModelPerformance", () => {
  it("shows the accuracy, the confusion matrix and the model choice", async () => {
    render(<ModelPerformance />);
    expect(await screen.findByTestId("accuracy")).toHaveTextContent("69.3%");
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Why Linear SVM")).toBeInTheDocument();
    expect(screen.getByText("Linear SVM has the highest accuracy of the three here.")).toBeInTheDocument();
    expect(screen.getByText("Used in the app")).toBeInTheDocument();
  });

  it("switches language and is honest when another model scores higher", async () => {
    const user = userEvent.setup();
    render(<ModelPerformance />);
    await screen.findByTestId("accuracy");
    await user.click(screen.getByRole("button", { name: "Roman Urdu" }));
    expect(screen.getByTestId("accuracy")).toHaveTextContent("64.0%");
    expect(screen.getByText("Logistic Regression scores 8.0 points higher on accuracy here. The app uses Linear SVM.")).toBeInTheDocument();
  });

  it("shows an error when the backend is down", async () => {
    api.modelMetrics.mockRejectedValue({});
    render(<ModelPerformance />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/Cannot reach the backend/);
  });
});
