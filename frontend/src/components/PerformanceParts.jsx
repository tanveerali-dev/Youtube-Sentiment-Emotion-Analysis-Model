import { LABELS, SENTIMENT, fmtInt, fmtPct, ratioPct } from "../lib/sentiment";

const rate = (value) => `${Math.max(0, Math.min(100, value * 100))}%`;

/** Horizontal bar with a label on the left and a value on the right. */
export function BarRow({ label, value, color = "var(--color-ink)", strong = false, note }) {
  return (
    <li className="grid grid-cols-[minmax(7rem,11rem)_1fr_4rem] items-center gap-3">
      <span className={strong ? "font-bold" : "text-slate"}>
        {label}
        {note && <span className="block text-xs font-normal text-slate">{note}</span>}
      </span>
      <span className="h-3.5 overflow-hidden rounded-full bg-mist" aria-hidden="true">
        <span className="bar-grow block h-full rounded-full" style={{ width: rate(value), background: color }} />
      </span>
      <span className={`text-right ${strong ? "font-bold" : "text-slate"}`}>{ratioPct(value)}</span>
    </li>
  );
}

export function ScoreBars({ accuracy, majority }) {
  return (
    <ul className="grid gap-4" aria-label="Accuracy compared with simple guesses">
      <BarRow label="Random guess" value={1 / 3} note="picks a mood by chance" />
      <BarRow label="Always the biggest class" value={majority} note="never looks at the comment" />
      <BarRow label="This model" value={accuracy} strong color="var(--color-ink)" />
    </ul>
  );
}

export function ConfusionMatrix({ matrix, labels = LABELS }) {
  const totals = matrix.map((row) => row.reduce((a, b) => a + b, 0));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[26rem] border-separate border-spacing-1.5 text-center">
        <caption className="mb-2 text-left text-sm text-slate">Each row is the mood a person gave. Each column is the mood the model picked.</caption>
        <thead>
          <tr>
            <td />
            {labels.map((l) => (
              <th key={l} scope="col" className="pb-1 text-sm font-semibold">
                <span className="block text-xs font-normal text-slate">Model said</span>
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={labels[i]}>
              <th scope="row" className="pr-2 text-right text-sm font-semibold">
                <span className="block text-xs font-normal text-slate">Person said</span>
                {labels[i]}
              </th>
              {row.map((count, j) => {
                const share = totals[i] ? count / totals[i] : 0;
                const diagonal = i === j;
                const tint = diagonal ? SENTIMENT[labels[i]].color : "var(--color-ink)";
                return (
                  <td
                    key={labels[j]}
                    className="rounded-xl px-2 py-3"
                    style={{ background: `color-mix(in srgb, ${tint} ${Math.round(share * (diagonal ? 100 : 55))}%, white)` }}
                  >
                    <span className="block text-xl font-extrabold">{fmtInt(count)}</span>
                    <span className="block text-xs text-ink/70">{fmtPct(share * 100, 0)} of row</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function matrixInsight(matrix, labels = LABELS) {
  const neutral = labels.indexOf("Neutral");
  let wrong = 0, neutralWrong = 0;
  matrix.forEach((row, i) => row.forEach((count, j) => {
    if (i === j) return;
    wrong += count;
    if (i === neutral || j === neutral) neutralWrong += count;
  }));
  return { wrong, neutralShare: wrong ? neutralWrong / wrong : 0 };
}

export function ClassBars({ report, labels = LABELS }) {
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      {labels.map((label) => {
        const r = report[label];
        return (
          <div key={label}>
            <h4 className="mb-3 flex items-center gap-2 text-lg font-bold">
              <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: SENTIMENT[label].color }} />
              {label}
            </h4>
            <ul className="grid gap-3">
              <BarRow label="Precision" value={r.precision} color={SENTIMENT[label].color} />
              <BarRow label="Recall" value={r.recall} color={SENTIMENT[label].color} />
              <BarRow label="F1 score" value={r["f1-score"]} color={SENTIMENT[label].color} strong />
            </ul>
            <p className="mt-2 text-sm text-slate">{fmtInt(r.support)} test comments</p>
          </div>
        );
      })}
    </div>
  );
}

export function ModelComparison({ comparison }) {
  return (
    <ul className="grid gap-4">
      {comparison.map((m) => (
        <li key={m.model} className={`rounded-2xl p-4 sm:p-5 ${m.deployed ? "bg-white ring-2 ring-ink" : "ring-1 ring-mist"}`}>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h4 className="text-lg font-bold">{m.model}</h4>
            {m.deployed && <span className="rounded-full bg-ink px-3 py-0.5 text-sm font-semibold text-white">Used in the app</span>}
          </div>
          <ul className="grid gap-2.5">
            <BarRow label="Accuracy" value={m.accuracy} strong={m.deployed} />
            <BarRow label="Macro F1" value={m.macro_f1} strong={m.deployed} />
          </ul>
        </li>
      ))}
    </ul>
  );
}

export function comparisonNote(comparison) {
  const deployed = comparison.find((m) => m.deployed);
  const best = comparison.reduce((a, b) => (b.accuracy > a.accuracy ? b : a));
  if (best.model === deployed.model) return `${deployed.model} has the highest accuracy of the three here.`;
  const gap = ((best.accuracy - deployed.accuracy) * 100).toFixed(1);
  return `${best.model} scores ${gap} points higher on accuracy here. The app uses ${deployed.model}.`;
}

export function TopTerms({ terms }) {
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      {LABELS.map((label) => (
        <div key={label}>
          <h4 className="mb-3 flex items-center gap-2 text-lg font-bold">
            <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: SENTIMENT[label].color }} />
            {label}
          </h4>
          <ul className="flex flex-wrap gap-2">
            {terms[label].map((term) => (
              <li key={term} className="rounded-full bg-white px-3 py-1 text-sm ring-1 ring-mist">{term}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const STEPS = [
  ["raw_rows", "Comments in the data file"],
  ["after_basic_cleaning", "After removing empty rows and bad labels"],
  ["after_removing_empty", "After cleaning removed all words"],
  ["after_duplicates_and_conflicts", "After removing repeats and conflicting labels"],
];

export function TrainingDetails({ dataset, bestParams, detector, metadata }) {
  const setting = Object.entries(bestParams ?? {}).map(([k, v]) => `${k.replace("clf__", "")} = ${v}`).join(", ");
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h4 className="mb-3 text-lg font-bold">What happened to the data</h4>
        <ol className="grid gap-2">
          {STEPS.map(([key, text]) => (
            <li key={key} className="flex items-baseline justify-between gap-4 border-b pb-2 rule">
              <span className="text-slate">{text}</span>
              <span className="font-bold">{fmtInt(dataset[key])}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-slate">
          {fmtInt(dataset.train_rows)} comments trained the model (80%). {fmtInt(dataset.test_rows)} comments (20%) were kept back for testing.
        </p>
      </div>
      <dl className="grid content-start gap-2">
        {[
          ["Best setting found", setting || "n/a"],
          ["Language detector accuracy", detector ? ratioPct(detector.accuracy) : "n/a"],
          ["Trained on", metadata?.training_date ? new Date(metadata.training_date).toLocaleDateString("en", { dateStyle: "medium" }) : "n/a"],
          ["scikit-learn", metadata?.sklearn_version ?? "n/a"],
        ].map(([term, value]) => (
          <div key={term} className="flex items-baseline justify-between gap-4 border-b pb-2 rule">
            <dt className="text-slate">{term}</dt>
            <dd className="text-right font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
