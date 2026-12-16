import { SENTIMENT } from "../lib/sentiment";

const MOUTH = {
  Negative: "M30 70 Q50 52 70 70",
  Neutral: "M32 66 L68 66",
  Positive: "M30 60 Q50 80 70 60",
};

export default function MoodFace({ label, size = 96, title }) {
  const color = SENTIMENT[label]?.color ?? "var(--color-neu)";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <circle cx="50" cy="50" r="46" fill={color} />
      <circle cx="35" cy="40" r="5" fill="var(--color-ink)" />
      <circle cx="65" cy="40" r="5" fill="var(--color-ink)" />
      <path d={MOUTH[label] ?? MOUTH.Neutral} fill="none" stroke="var(--color-ink)" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
