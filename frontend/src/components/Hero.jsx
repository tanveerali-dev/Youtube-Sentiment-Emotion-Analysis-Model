import { useMemo } from "react";
import Crowd, { decorativeItems } from "./Crowd";
import Mascots from "./Mascots";

const FACTS = [
  { color: "var(--color-pos)", text: "Language detected automatically" },
  { color: "var(--color-neu)", text: "English, Roman Urdu or a mix" },
  { color: "var(--color-neg)", text: "Honest accuracy page included" },
];

// Small, self-contained animations for the hero only (names start with "hero-" so nothing else is affected).
const HERO_CSS = `
@keyframes hero-drift { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(28px,-22px,0) scale(1.07); } }
@keyframes hero-drift-b { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(-26px,20px,0) scale(1.05); } }
@keyframes hero-spin { to { transform: rotate(360deg); } }
@keyframes hero-spin-rev { to { transform: rotate(-360deg); } }
@keyframes hero-pulse { 0%,100% { opacity: .75; transform: scale(1); } 50% { opacity: 1; transform: scale(1.04); } }
/* soft fade on the left and right edge of the 3D picture, so the canvas edge is never visible */
.hero-stage canvas { -webkit-mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent); mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent); }
@media (prefers-reduced-motion: reduce) { .hero-anim { animation: none !important; } }
`;

export default function Hero({ onPick }) {
  // positive -> neutral -> negative (left to right), same order as the mascots
  const strip = useMemo(() => {
    const items = decorativeItems(108);
    return Array.isArray(items) ? [...items].reverse() : items;
  }, []);
  return (
    <section className="relative isolate -mt-[4.6rem] overflow-hidden pt-[4.6rem]">
      <style>{HERO_CSS}</style>

      {/* soft colour washes behind the hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          // fade the colour out at the bottom so there is no hard edge between the hero and the page
          maskImage: "linear-gradient(to bottom, black 65%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, black 65%, transparent)",
          background:
            "radial-gradient(60rem 26rem at 8% 0%, rgb(143 148 255 / .28), transparent 70%), radial-gradient(48rem 26rem at 100% 6%, rgb(31 201 154 / .22), transparent 70%), radial-gradient(44rem 24rem at 58% 100%, rgb(255 90 128 / .14), transparent 70%)",
        }}
      />

      {/* big blurred colour orbs that drift slowly (gives the page depth) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div
          className="hero-anim absolute -left-24 top-24 h-72 w-72 rounded-full blur-3xl"
          style={{ background: "rgb(143 148 255 / .30)", animation: "hero-drift 16s ease-in-out infinite" }}
        />
        <div
          className="hero-anim absolute right-[-4rem] top-10 h-80 w-80 rounded-full blur-3xl"
          style={{ background: "rgb(31 201 154 / .24)", animation: "hero-drift-b 19s ease-in-out infinite" }}
        />
        <div
          className="hero-anim absolute bottom-10 left-[38%] h-64 w-64 rounded-full blur-3xl"
          style={{ background: "rgb(255 90 128 / .18)", animation: "hero-drift 22s ease-in-out infinite" }}
        />
      </div>

      {/* faint dotted grid, strongest in the middle and fading out at the edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage: "radial-gradient(rgb(23 25 63 / .10) 1.1px, transparent 1.3px)",
          backgroundSize: "24px 24px",
          maskImage: "radial-gradient(ellipse 70% 60% at 62% 38%, black, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 62% 38%, black, transparent 75%)",
        }}
      />

      <div className="mx-auto grid max-w-6xl items-center gap-4 px-5 pb-10 pt-6 lg:grid-cols-[0.92fr_1.08fr] lg:gap-2 lg:pt-12">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-neu-ink shadow-[0_10px_24px_-14px_rgba(23,25,63,0.45)] ring-1 ring-mist backdrop-blur">
            <span aria-hidden="true" className="flex gap-1">
              <span className="h-2 w-2 rounded-full bg-neg" /><span className="h-2 w-2 rounded-full bg-neu" /><span className="h-2 w-2 rounded-full bg-pos" />
            </span>
            Comment mood for YouTube
          </p>
          <h1 className="display mt-5 text-[2.7rem] font-extrabold leading-[0.97] sm:text-6xl lg:text-[4.4rem]">
            How does the comment section <span className="mood-text">feel</span>?
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate sm:text-xl">
            Paste a YouTube link. SentiMind reads the comments in English, Roman Urdu or a mix of both, and counts how many are positive, neutral and negative.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <button
              type="button"
              onClick={() => onPick("video")}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-3.5 text-base font-bold text-white shadow-[0_22px_34px_-16px_rgba(23,25,63,0.75)] transition hover:-translate-y-0.5 hover:bg-ink-soft sm:px-7 sm:text-lg"
            >
              Analyze a video
              <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 10h11M11 5l5 5-5 5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onPick("comment")}
              className="rounded-full bg-white px-4 py-3.5 text-base font-bold text-ink shadow-[0_18px_30px_-18px_rgba(23,25,63,0.45)] ring-1 ring-mist transition hover:-translate-y-0.5 hover:ring-ink sm:px-7 sm:text-lg"
            >
              Try one comment
            </button>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2.5 text-[0.95rem] font-semibold text-slate">
            {FACTS.map((fact) => (
              <li
                key={fact.text}
                className="flex items-center gap-2 rounded-full bg-white/75 px-3.5 py-1.5 shadow-[0_10px_22px_-16px_rgba(23,25,63,0.5)] ring-1 ring-mist backdrop-blur"
              >
                <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: fact.color }} />
                {fact.text}
              </li>
            ))}
          </ul>
        </div>

        {/* open 3D stage: no card, no border, the mascots stand straight on the page */}
        <div className="hero-stage relative isolate lg:-mr-10">
          <div className="relative">
            {/* spotlight + floor glow + orbit rings sit behind the 3D scene */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
              <div
                className="hero-anim absolute h-[86%] max-w-full aspect-square rounded-full"
                style={{
                  background: "radial-gradient(circle, rgb(255 255 255 / .95) 0%, rgb(255 255 255 / .6) 40%, transparent 70%)",
                  animation: "hero-pulse 7s ease-in-out infinite",
                }}
              />
              <div
                className="hero-anim absolute h-[90%] max-w-full aspect-square rounded-full"
                style={{ border: "1.5px dashed rgb(143 148 255 / .45)", animation: "hero-spin 70s linear infinite" }}
              >
                <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pos shadow-[0_0_18px_rgb(31_201_154/0.8)]" />
                <span className="absolute bottom-[14%] left-[6%] h-2.5 w-2.5 rounded-full bg-neg shadow-[0_0_16px_rgb(255_90_128/0.8)]" />
              </div>
              <div
                className="hero-anim absolute h-[104%] max-w-full aspect-square rounded-full"
                style={{ border: "1.5px dotted rgb(255 90 128 / .35)", animation: "hero-spin-rev 95s linear infinite" }}
              >
                <span className="absolute right-[8%] top-[12%] h-2.5 w-2.5 rounded-full bg-neu shadow-[0_0_16px_rgb(143_148_255/0.85)]" />
              </div>
              <div
                className="absolute bottom-[13%] left-1/2 h-[13%] w-[82%] -translate-x-1/2 rounded-[50%]"
                style={{ background: "radial-gradient(ellipse at center, rgb(143 148 255 / .30), rgb(31 201 154 / .14) 50%, transparent 72%)", filter: "blur(6px)" }}
              />
            </div>
            <Mascots className="h-[clamp(300px,46vw,540px)] w-full" />
          </div>
          <div className="mx-auto mt-3 max-w-md px-4">
            <Crowd items={strip} rows={3} decorative />
            <p className="mt-2 text-center text-sm text-slate">Every dot is a comment. SentiMind sorts them into three moods.</p>
          </div>
        </div>
      </div>
    </section>
  );
}