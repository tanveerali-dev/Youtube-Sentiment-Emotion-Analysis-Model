import { useEffect, useState } from "react";

// `short` is the label used on narrow phone screens so the header never overflows.
const PAGES = [
  { id: "analyze", label: "Analyze", short: "Analyze" },
  { id: "performance", label: "Model performance", short: "Performance" },
];

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span aria-hidden="true" className="flex -space-x-1.5">
        <span className="h-4 w-4 rounded-full bg-neg ring-2 ring-chalk" />
        <span className="h-4 w-4 rounded-full bg-neu ring-2 ring-chalk" />
        <span className="h-4 w-4 rounded-full bg-pos ring-2 ring-chalk" />
      </span>
      <span className="display text-xl font-extrabold sm:text-2xl">SentiMind</span>
    </span>
  );
}

export default function Navbar({ page, onPage }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className={`sticky top-0 z-30 transition-colors ${scrolled ? "bg-chalk/85 shadow-[0_1px_0_rgba(23,25,63,0.07)] backdrop-blur-md" : "bg-transparent"}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:gap-4 sm:px-5">
        <button type="button" onClick={() => onPage("analyze")} aria-label="SentiMind, go to Analyze">
          <Wordmark />
        </button>
        <nav aria-label="Main" className="flex gap-1 sm:gap-2">
          {PAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              aria-current={page === item.id ? "page" : undefined}
              onClick={() => onPage(item.id)}
              className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold transition-colors sm:px-3.5 sm:text-[0.95rem] ${
                page === item.id ? "bg-ink text-white" : "text-slate hover:text-ink"
              }`}
            >
              <span className="sm:hidden" aria-hidden="true">{item.short}</span>
              <span className="hidden sm:inline" aria-hidden="true">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
