import MoodFace from "./MoodFace";
import { LABELS, SENTIMENT, describeLanguage, fmtPct, prettyToken } from "../lib/sentiment";

export default function SingleResult({ result }) {
  const mood = SENTIMENT[result.label];
  const tokens = result.cleaned_text.split(" ").filter(Boolean);
  return (
    <section aria-label="Sentiment result" className="on-ink overflow-hidden rounded-[2rem] bg-ink text-white">
      <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[auto_1fr] lg:gap-14">
        <div className="flex items-center gap-5 lg:flex-col lg:items-start">
          <MoodFace label={result.label} size={112} />
          <div>
            <p className="text-white/70">This comment is</p>
            <p className="display text-5xl font-extrabold sm:text-6xl" style={{ color: mood.color }} data-testid="single-label">
              {result.label}
            </p>
            <p className="mt-2 inline-flex rounded-full bg-white/10 px-3 py-1 text-sm text-white/80" data-testid="detected-language">Detected: {describeLanguage(result)}</p>
          </div>
        </div>
        <div className="grid content-center gap-6">
          <ul className="grid gap-4">
            {LABELS.map((label) => (
              <li key={label} className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-3">
                <span className="font-semibold">{label}</span>
                <span className="h-3 overflow-hidden rounded-full bg-white/10">
                  <span className="bar-grow block h-full rounded-full" style={{ width: `${result.scores[label]}%`, background: SENTIMENT[label].color }} />
                </span>
                <span className="text-right font-semibold">{fmtPct(result.scores[label])}</span>
              </li>
            ))}
          </ul>
          <div className="border-t pt-5 rule">
            <p className="mb-2 text-sm font-medium text-white/70">Words the model kept after cleaning</p>
            <p className="flex flex-wrap gap-2">
              {tokens.map((token, i) => (
                <span key={`${token}-${i}`} className="rounded-full bg-white/10 px-3 py-1 text-sm">{prettyToken(token)}</span>
              ))}
            </p>
            <p className="mt-4 max-w-prose text-sm text-white/60">
              The three scores add up to 100. They show how strongly the model leans to each mood, and are not exact probabilities.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
