import { useId } from "react";

/** A row of mutually exclusive buttons (like radio buttons). */
export default function SegmentedControl({ label, options, value, onChange, tone = "light", size = "md" }) {
  const id = useId();
  const dark = tone === "dark";
  return (
    <div role="group" aria-labelledby={label ? id : undefined} className="inline-flex flex-col gap-2 self-start justify-self-start">
      {label && <span id={id} className={`text-sm font-medium ${dark ? "text-white/70" : "text-slate"}`}>{label}</span>}
      <div className={`inline-flex rounded-full p-1 ${dark ? "bg-white/10" : "bg-chalk ring-1 ring-mist"}`}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={`rounded-full font-semibold transition-colors ${size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2 text-[0.95rem]"} ${
                active ? (dark ? "bg-white text-ink" : "bg-ink text-white") : dark ? "text-white/80 hover:text-white" : "text-slate hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
