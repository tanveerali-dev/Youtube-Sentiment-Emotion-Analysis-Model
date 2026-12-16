import { useMemo, useState } from "react";
import SegmentedControl from "./SegmentedControl";
import { LABELS, LANGUAGES, SENTIMENT, fmtInt, languageName } from "../lib/sentiment";

const PAGE = 40;
const LANGUAGE_FILTER = [{ value: "all", label: "All" }, ...LANGUAGES];

export default function CommentExplorer({ comments }) {
  const [label, setLabel] = useState("all");
  const [language, setLanguage] = useState("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);

  const hasMixed = useMemo(() => comments.some((c) => c.language === "mixed"), [comments]);
  const counts = useMemo(() => LABELS.reduce((acc, l) => ({ ...acc, [l]: comments.filter((c) => c.label === l).length }), {}), [comments]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return comments.filter(
      (c) => (label === "all" || c.label === label) && (language === "all" || c.language === language) && (!needle || c.text.toLowerCase().includes(needle)),
    );
  }, [comments, label, language, query]);

  const reset = (setter) => (value) => { setter(value); setShown(PAGE); };

  return (
    <section aria-labelledby="comments-title">
      <h2 id="comments-title" className="display text-3xl font-extrabold">Read the comments</h2>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <SegmentedControl
          label="Mood"
          size="sm"
          value={label}
          onChange={reset(setLabel)}
          options={[{ value: "all", label: `All ${fmtInt(comments.length)}` }, ...LABELS.map((l) => ({ value: l, label: `${l} ${fmtInt(counts[l])}` }))]}
        />
        <SegmentedControl label="Language" size="sm" value={language} onChange={reset(setLanguage)} options={hasMixed ? [...LANGUAGE_FILTER, { value: "mixed", label: "Mixed" }] : LANGUAGE_FILTER} />
        <div className="min-w-[12rem] flex-1 sm:max-w-xs">
          <label htmlFor="comment-search" className="mb-2 block text-sm font-medium text-slate">Search</label>
          <input
            id="comment-search"
            type="search"
            value={query}
            onChange={(e) => reset(setQuery)(e.target.value)}
            placeholder="Find a word"
            className="w-full rounded-full bg-white px-4 py-2 ring-1 ring-mist"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-white px-5 py-6 text-slate ring-1 ring-mist">No comments match these filters. Clear the search or pick another mood.</p>
      ) : (
        <ol className="mt-4 border-t rule" data-testid="comment-list">
          {filtered.slice(0, shown).map((c) => (
            <li key={c.id} className="grid grid-cols-[0.5rem_1fr] gap-4 border-b py-4 rule">
              <span aria-hidden="true" className="rounded-full" style={{ background: SENTIMENT[c.label].color }} />
              <div className="min-w-0">
                <p className="whitespace-pre-line break-words text-[1.02rem] leading-relaxed">{c.text}</p>
                <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-slate">
                  <span className="font-bold" style={{ color: SENTIMENT[c.label].ink }}>{c.label}</span>
                  <span>score {Math.round(c.confidence)}%</span>
                  <span>{languageName(c.language)}</span>
                  <span>{c.author}</span>
                  {c.likes > 0 && <span>{fmtInt(c.likes)} {c.likes === 1 ? "like" : "likes"}</span>}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {filtered.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-6 rounded-full bg-white px-6 py-3 font-semibold ring-1 ring-mist transition hover:bg-ink hover:text-white">
          Show {Math.min(PAGE, filtered.length - shown)} more of {fmtInt(filtered.length - shown)} left
        </button>
      )}
    </section>
  );
}
