import { useMemo } from "react";
import Crowd from "./Crowd";
import { LABELS, SENTIMENT, fmtInt, fmtPct } from "../lib/sentiment";

export default function MoodStage({ summary, comments }) {
  const items = useMemo(
    () => LABELS.flatMap((label) => comments.filter((c) => c.label === label).sort((a, b) => b.confidence - a.confidence)),
    [comments],
  );
  const net = summary.net_score;
  return (
    <section aria-label="Overall mood" className="on-ink overflow-hidden rounded-[2rem] bg-ink text-white">
      <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-12">
        <div>
          <p className="text-white/70">Based on {fmtInt(summary.analyzed)} comments</p>
          <h2 className="display mt-2 text-5xl font-extrabold leading-[0.98] sm:text-6xl" data-testid="verdict">{summary.verdict}</h2>
          <p className="mt-4 max-w-sm text-white/70">
            Net mood is {net > 0 ? "+" : ""}{net.toFixed(1)} points: the share of positive comments minus the share of negative ones.
          </p>
        </div>
        <div>
          <Crowd items={items} />
          <p className="mt-3 text-sm text-white/60">Each dot is one comment, grouped by mood. The full list is further down.</p>
        </div>
      </div>

      <dl className="grid grid-cols-3 border-t rule">
        {LABELS.map((label, i) => (
          <div key={label} className={`px-4 py-5 sm:px-10 sm:py-7 ${i ? "border-l rule" : ""}`}>
            <dt className="flex items-center gap-2 text-sm font-medium text-white/70 sm:text-base">
              <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: SENTIMENT[label].color }} />
              {label}
            </dt>
            <dd className="display mt-1 text-3xl font-extrabold sm:text-5xl" style={{ color: SENTIMENT[label].color }} data-testid={`pct-${label}`}>
              {fmtPct(summary.percentages[label])}
            </dd>
            <dd className="text-sm text-white/60">{fmtInt(summary.counts[label])} comments</dd>
          </div>
        ))}
      </dl>
      <div aria-hidden="true" className="flex h-3">
        {LABELS.map((label) => (
          <span key={label} className="bar-grow block h-full" style={{ flexBasis: `${summary.percentages[label]}%`, background: SENTIMENT[label].color }} />
        ))}
      </div>
    </section>
  );
}
