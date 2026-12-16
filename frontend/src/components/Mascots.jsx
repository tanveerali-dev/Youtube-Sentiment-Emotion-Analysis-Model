import { useEffect, useRef, useState } from "react";
import MoodFace from "./MoodFace";
import { LABELS } from "../lib/sentiment";

const LABEL = "Three animated mascots for negative, neutral and positive comments";
const canUseWebGL = () => typeof window !== "undefined" && typeof window.WebGLRenderingContext !== "undefined";

/**
 * The three animated mascots. The 3D scene (three.js) is loaded only when this component appears,
 * so the rest of the page opens fast. Without WebGL it shows three flat faces instead.
 */
export default function Mascots({ className = "" }) {
  const hostRef = useRef(null);
  const [failed, setFailed] = useState(() => !canUseWebGL());

  useEffect(() => {
    if (failed) return undefined;
    let cancelled = false;
    let scene = null;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    import("../lib/mascots.js")
      .then(({ createMascots }) => {
        if (cancelled || !hostRef.current) return;
        try {
          scene = createMascots(hostRef.current, { reducedMotion: reduced });
        } catch {
          setFailed(true);
        }
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      scene?.dispose();
    };
  }, [failed]);

  if (failed) {
    return (
      <div role="img" aria-label={LABEL} data-testid="mascots-fallback" className={`flex items-end justify-center gap-5 pb-4 sm:gap-10 ${className}`}>
        {LABELS.map((label) => (
          <div key={label} className="flex flex-col items-center gap-2">
            <MoodFace label={label} size={96} />
            <span className="text-sm font-bold">{label}</span>
          </div>
        ))}
      </div>
    );
  }
  return <div ref={hostRef} role="img" aria-label={LABEL} data-testid="mascots" className={`relative ${className}`} />;
}
