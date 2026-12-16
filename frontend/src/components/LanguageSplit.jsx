import { LABELS, SENTIMENT, SKIP_REASONS, fmtInt, fmtPct, languageName } from "../lib/sentiment";

function MiniBar({ breakdown }) {
  return (
    <div aria-hidden="true" className="flex h-2.5 overflow-hidden rounded-full bg-mist">
      {LABELS.map((label) => (
        <span key={label} className="block h-full" style={{ flexBasis: `${breakdown.percentages[label]}%`, background: SENTIMENT[label].color }} />
      ))}
    </div>
  );
}

export default function LanguageSplit({ byLanguage, summary }) {
  // The Mixed column only appears when some comments really mix English and Roman Urdu.
  const columns = Object.entries(byLanguage).filter(([key, b]) => key !== "mixed" || b.analyzed > 0);
  const skippedTotal = Object.values(summary.skipped).reduce((a, b) => a + b, 0);
  return (
    <section aria-labelledby="languages-title">
      <h2 id="languages-title" className="display text-3xl font-extrabold">Language by language</h2>
      <p className="mt-1 text-slate">Each comment is checked for English, Roman Urdu or a mix of both, automatically.</p>
      <div className={`mt-6 grid gap-8 ${columns.length === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2"}`}>
        {columns.map(([language, breakdown]) => (
          <div key={language} className="border-t-2 border-ink pt-4">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h3 className="text-xl font-bold">{languageName(language)}</h3>
              <p className="text-slate">{fmtInt(breakdown.analyzed)} comments</p>
            </div>
            {breakdown.analyzed ? (
              <>
                <MiniBar breakdown={breakdown} />
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
                  {LABELS.map((label) => (
                    <li key={label} className="flex items-center gap-1.5">
                      <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: SENTIMENT[label].color }} />
                      {label} {fmtPct(breakdown.percentages[label])}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-slate">No comments in this language.</p>
            )}
          </div>
        ))}
      </div>
      {skippedTotal > 0 && (
        <p className="mt-6 rounded-2xl bg-white px-5 py-4 text-slate ring-1 ring-mist">
          <span className="font-semibold text-ink">{fmtInt(skippedTotal)} comments were skipped:</span>{" "}
          {Object.entries(summary.skipped).filter(([, n]) => n > 0).map(([key, n]) => `${fmtInt(n)} ${SKIP_REASONS[key]}`).join("; ")}.
        </p>
      )}
    </section>
  );
}
