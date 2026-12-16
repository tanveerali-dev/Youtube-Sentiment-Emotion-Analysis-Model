import { SENTIMENT } from "../lib/sentiment";

const CELL = 20;

// Small deterministic pseudo-random number so dots always start from the same scattered spots.
const noise = (i, salt) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function rowsFor(count) {
  return Math.max(5, Math.min(14, Math.round(Math.sqrt(count / 2))));
}

/**
 * One dot per comment. Items arrive already grouped, so every mood forms its own block.
 * `decorative` hides it from screen readers and removes the hover text.
 */
export default function Crowd({ items, rows, decorative = false, loading = false, className = "" }) {
  const total = items.length;
  const rowCount = rows ?? rowsFor(total);
  const cols = Math.max(1, Math.ceil(total / rowCount));
  const width = cols * CELL + CELL / 2;
  const height = rowCount * CELL + CELL / 2;
  const counts = items.reduce((acc, item) => ({ ...acc, [item.label]: (acc[item.label] ?? 0) + 1 }), {});
  const summary = `${total} comments: ${counts.Negative ?? 0} negative, ${counts.Neutral ?? 0} neutral, ${counts.Positive ?? 0} positive`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`block h-auto w-full ${className}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : summary}
      aria-hidden={decorative ? true : undefined}
      data-testid="crowd"
    >
      {items.map((item, i) => {
        const col = Math.floor(i / rowCount);
        const row = i % rowCount;
        const cx = col * CELL + CELL / 2 + CELL / 4;
        const cy = row * CELL + CELL / 2 + (col % 2 ? CELL / 4 : 0);
        const style = {
          "--dx": `${(noise(i, 1) - 0.5) * 220}px`,
          "--dy": `${(noise(i, 2) - 0.5) * 160}px`,
          "--delay": `${Math.min(i * 4, 1100)}ms`,
        };
        return (
          <circle
            key={item.id ?? i}
            cx={cx}
            cy={cy}
            r={CELL * 0.36}
            fill={SENTIMENT[item.label]?.color}
            className={`dot ${loading ? "dot-breathe" : "dot-settle"}`}
            style={style}
            data-label={item.label}
          >
            {!decorative && item.text && <title>{`${item.label}: ${item.text.slice(0, 140)}`}</title>}
          </circle>
        );
      })}
    </svg>
  );
}

/** Dots for the idle hero. They are decoration only and carry no real data. */
export function decorativeItems(count = 150) {
  const labels = ["Negative", "Neutral", "Positive"];
  const items = Array.from({ length: count }, (_, i) => ({ id: `d${i}`, label: labels[Math.floor(noise(i, 9) * 3) % 3] }));
  return items.sort((a, b) => labels.indexOf(a.label) - labels.indexOf(b.label));
}
