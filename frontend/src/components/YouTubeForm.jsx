import { useState } from "react";
import SegmentedControl from "./SegmentedControl";

const COUNTS = [50, 100, 200, 500].map((n) => ({ value: n, label: String(n) }));
const ORDERS = [
  { value: "relevance", label: "Top comments" },
  { value: "time", label: "Newest" },
];

export default function YouTubeForm({ onSubmit, busy }) {
  const [url, setUrl] = useState("");
  const [count, setCount] = useState(200);
  const [order, setOrder] = useState("relevance");
  const [problem, setProblem] = useState("");

  function submit(event) {
    event.preventDefault();
    if (!url.trim()) return setProblem("Paste a YouTube link first.");
    setProblem("");
    onSubmit({ url: url.trim(), max_comments: count, order });
  }

  return (
    <form onSubmit={submit} className="grid gap-5" noValidate>
      <div>
        <label htmlFor="video-url" className="mb-2 block text-sm font-medium text-slate">YouTube video link</label>
        <input
          id="video-url"
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck="false"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? "video-url-error" : "video-url-help"}
          className="w-full rounded-2xl bg-chalk px-5 py-4 text-lg text-ink ring-1 ring-mist placeholder:text-slate/60 focus:bg-white"
        />
        {problem ? (
          <p id="video-url-error" className="mt-2 text-sm font-medium text-neg-ink">{problem}</p>
        ) : (
          <p id="video-url-help" className="mt-2 text-sm text-slate">
            Reads top-level comments only. English and Roman Urdu are detected automatically.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-wrap items-end gap-5">
          <SegmentedControl label="Comments to read" options={COUNTS} value={count} onChange={setCount} size="sm" />
          <SegmentedControl label="Which comments" options={ORDERS} value={order} onChange={setOrder} size="sm" />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-ink px-8 py-3.5 text-lg font-bold text-white transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:translate-y-0 disabled:opacity-60"
        >
          {busy ? "Reading comments..." : "Analyze comments"}
        </button>
      </div>
    </form>
  );
}
