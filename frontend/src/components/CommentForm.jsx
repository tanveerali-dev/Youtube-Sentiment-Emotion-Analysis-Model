import { useState } from "react";

// English, Roman Urdu and a mix of both, so people can see that no language has to be chosen.
const EXAMPLES = ["This is not good at all", "Bohat zabardast video hai bhai", "Bhai this video is so good", "Ye bilkul acha nahi hai"];

export default function CommentForm({ onSubmit, busy }) {
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");

  function submit(event) {
    event.preventDefault();
    if (!text.trim()) return setProblem("Write a comment first.");
    setProblem("");
    onSubmit({ text: text.trim() }); // the language is detected by the backend
  }

  return (
    <form onSubmit={submit} className="grid gap-5" noValidate>
      <div>
        <label htmlFor="comment-text" className="mb-2 block text-sm font-medium text-slate">Your comment</label>
        <textarea
          id="comment-text"
          rows={4}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste one comment..."
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? "comment-error" : "comment-help"}
          className="w-full resize-y rounded-2xl bg-chalk px-5 py-4 text-lg text-ink ring-1 ring-mist placeholder:text-slate/60 focus:bg-white"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          {problem ? (
            <p id="comment-error" className="font-medium text-neg-ink">{problem}</p>
          ) : (
            <p id="comment-help" className="text-slate">Write in English, Roman Urdu or a mix of both. The language is detected for you.</p>
          )}
          <p className="text-slate">{text.length} / 2000</p>
        </div>
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Examples">
          {EXAMPLES.map((example) => (
            <li key={example}>
              <button type="button" onClick={() => setText(example)} className="rounded-full bg-chalk px-3.5 py-1.5 text-sm text-ink ring-1 ring-mist transition hover:bg-white">
                {example}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-ink px-8 py-3.5 text-lg font-bold text-white transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:translate-y-0 disabled:opacity-60"
        >
          {busy ? "Checking..." : "Check sentiment"}
        </button>
      </div>
    </form>
  );
}
