import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Dashboard from "./Dashboard";
import { singleResponse, videoResponse } from "../testData";
import * as api from "../services/api";

vi.mock("../services/api", async (original) => ({ ...(await original()), analyzeVideo: vi.fn(), predictComment: vi.fn() }));

beforeEach(() => vi.clearAllMocks());

async function analyze(user) {
  await user.type(screen.getByLabelText(/youtube video link/i), "https://youtu.be/dQw4w9WgXcQ");
  await user.click(screen.getByRole("button", { name: /analyze comments/i }));
}

describe("YouTube analysis", () => {
  it("asks for a link before calling the API", async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await user.click(screen.getByRole("button", { name: /analyze comments/i }));
    expect(screen.getByText("Paste a YouTube link first.")).toBeInTheDocument();
    expect(api.analyzeVideo).not.toHaveBeenCalled();
  });

  it("sends the chosen options and shows the mood", async () => {
    api.analyzeVideo.mockResolvedValue(videoResponse);
    const user = userEvent.setup();
    render(<Dashboard />);
    await user.click(screen.getByRole("button", { name: "500" }));
    await user.click(screen.getByRole("button", { name: "Newest" }));
    await analyze(user);
    expect(api.analyzeVideo).toHaveBeenCalledWith({ url: "https://youtu.be/dQw4w9WgXcQ", max_comments: 500, order: "time" });
    expect(await screen.findByTestId("verdict")).toHaveTextContent("Mostly positive");
    expect(screen.getByTestId("pct-Positive")).toHaveTextContent("50.0%");
    expect(screen.getByText("Demo video")).toBeInTheDocument();
    expect(screen.getByText(/2 comments were skipped/)).toBeInTheDocument();
  });

  it("filters the comment list by mood and by search", async () => {
    api.analyzeVideo.mockResolvedValue(videoResponse);
    const user = userEvent.setup();
    render(<Dashboard />);
    await analyze(user);
    const list = await screen.findByTestId("comment-list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    await user.click(screen.getByRole("button", { name: /^Negative 1$/ }));
    expect(within(screen.getByTestId("comment-list")).getAllByRole("listitem")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: /^All 4$/ }));
    await user.type(screen.getByLabelText("Search"), "zabardast");
    expect(within(screen.getByTestId("comment-list")).getAllByRole("listitem")).toHaveLength(1);
    await user.clear(screen.getByLabelText("Search"));
    await user.type(screen.getByLabelText("Search"), "nothing like this");
    expect(screen.getByText(/No comments match these filters/)).toBeInTheDocument();
  });

  it("shows the API error message", async () => {
    api.analyzeVideo.mockRejectedValue({ response: { data: { detail: "Comments are turned off for this video." } } });
    const user = userEvent.setup();
    render(<Dashboard />);
    await analyze(user);
    expect(await screen.findByRole("alert")).toHaveTextContent("Comments are turned off for this video.");
  });

  it("explains when every comment was skipped", async () => {
    const empty = { ...videoResponse, comments: [], summary: { ...videoResponse.summary, analyzed: 0, fetched: 3, skipped: { unsupported_script: 3, no_text: 0 } } };
    api.analyzeVideo.mockResolvedValue(empty);
    const user = userEvent.setup();
    render(<Dashboard />);
    await analyze(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(/skipped all 3 comments/);
  });
});

describe("single comment", () => {
  it("needs no language choice: the language is detected and shown", async () => {
    api.predictComment.mockResolvedValue(singleResponse);
    const user = userEvent.setup();
    render(<Dashboard />);
    await user.click(screen.getByRole("button", { name: "Single comment" }));
    expect(screen.queryByRole("button", { name: "Roman Urdu" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Bhai this video is so good" }));
    await user.click(screen.getByRole("button", { name: /check sentiment/i }));
    expect(api.predictComment).toHaveBeenCalledWith({ text: "Bhai this video is so good" });
    expect(await screen.findByTestId("single-label")).toHaveTextContent("Negative");
    expect(screen.getByTestId("detected-language")).toHaveTextContent("Detected: a mix of English 55% and Roman Urdu 45%");
    expect(screen.getByText("?")).toBeInTheDocument(); // "qmark" is shown as a question mark
  });

  it("asks for text first", async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await user.click(screen.getByRole("button", { name: "Single comment" }));
    await user.click(screen.getByRole("button", { name: /check sentiment/i }));
    expect(screen.getByText("Write a comment first.")).toBeInTheDocument();
    expect(api.predictComment).not.toHaveBeenCalled();
  });

  it("shows API errors", async () => {
    api.predictComment.mockRejectedValue({});
    const user = userEvent.setup();
    render(<Dashboard />);
    await user.click(screen.getByRole("button", { name: "Single comment" }));
    await user.type(screen.getByLabelText("Your comment"), "hello there");
    await user.click(screen.getByRole("button", { name: /check sentiment/i }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/Cannot reach the backend/));
  });
});

describe("hero", () => {
  it("shows the mascots (flat faces when WebGL is not available) and the how-it-works steps", () => {
    render(<Dashboard />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("How does the comment section feel?");
    expect(screen.getByRole("img", { name: /three animated mascots/i })).toBeInTheDocument();
    expect(screen.getByText("Language is detected")).toBeInTheDocument();
  });

  it("the hero buttons switch the tab", async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await user.click(screen.getByRole("button", { name: "Try one comment" }));
    expect(screen.getByLabelText("Your comment")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Analyze a video" }));
    expect(screen.getByLabelText(/youtube video link/i)).toBeInTheDocument();
  });
});
