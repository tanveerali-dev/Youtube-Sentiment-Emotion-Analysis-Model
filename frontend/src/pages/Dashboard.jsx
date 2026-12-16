import { useRef, useState } from "react";
import CommentExplorer from "../components/CommentExplorer";
import CommentForm from "../components/CommentForm";
import ErrorNotice from "../components/ErrorNotice";
import Hero from "../components/Hero";
import HowItWorks from "../components/HowItWorks";
import LanguageSplit from "../components/LanguageSplit";
import LoadingStage from "../components/LoadingStage";
import MoodStage from "../components/MoodStage";
import SegmentedControl from "../components/SegmentedControl";
import SingleResult from "../components/SingleResult";
import VideoHeader from "../components/VideoHeader";
import YouTubeForm from "../components/YouTubeForm";
import { analyzeVideo, errorMessage, predictComment } from "../services/api";
import { SKIP_REASONS, fmtInt } from "../lib/sentiment";

const MODES = [
  { value: "video", label: "YouTube video" },
  { value: "comment", label: "Single comment" },
];

export default function Dashboard() {
  const [mode, setMode] = useState("video");
  const [video, setVideo] = useState({ status: "idle" });
  const [single, setSingle] = useState({ status: "idle" });
  const consoleRef = useRef(null);
  const resultsRef = useRef(null);

  const reveal = () => requestAnimationFrame(() => resultsRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }));

  // The hero buttons choose a tab, scroll to the form and put the cursor in the right field.
  function pick(nextMode) {
    setMode(nextMode);
    requestAnimationFrame(() => {
      consoleRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
      document.getElementById(nextMode === "video" ? "video-url" : "comment-text")?.focus({ preventScroll: true });
    });
  }

  async function analyze(values) {
    setVideo({ status: "loading" });
    reveal();
    try {
      setVideo({ status: "done", data: await analyzeVideo(values) });
    } catch (error) {
      setVideo({ status: "error", error: errorMessage(error) });
    }
  }

  async function check(values) {
    setSingle({ status: "loading" });
    reveal();
    try {
      setSingle({ status: "done", data: await predictComment(values) });
    } catch (error) {
      setSingle({ status: "error", error: errorMessage(error) });
    }
  }

  const idle = video.status === "idle" && single.status === "idle";

  return (
    <main>
      <Hero onPick={pick} />
      <div className="mx-auto max-w-6xl px-5 pb-20">
        <section ref={consoleRef} aria-label="Analyze" className="mt-4 scroll-mt-24 rounded-[1.75rem] bg-white p-5 shadow-[0_28px_70px_-36px_rgba(23,25,63,0.45)] ring-1 ring-mist sm:p-8">
          <SegmentedControl options={MODES} value={mode} onChange={setMode} />
          <div className="mt-6">
            {mode === "video" ? <YouTubeForm onSubmit={analyze} busy={video.status === "loading"} /> : <CommentForm onSubmit={check} busy={single.status === "loading"} />}
          </div>
        </section>

        <div ref={resultsRef} className="scroll-mt-24">
          {mode === "video" ? <VideoResults state={video} /> : <SingleResults state={single} />}
        </div>
        {idle && <HowItWorks />}
      </div>
    </main>
  );
}

function VideoResults({ state }) {
  if (state.status === "idle") return null;
  if (state.status === "loading")
    return (
      <div className="mt-10">
        <LoadingStage title="Reading the comments" note="Fetching comments from YouTube and classifying each one. Large videos can take up to 20 seconds." />
      </div>
    );
  if (state.status === "error")
    return (
      <div className="mt-10">
        <ErrorNotice title="Could not analyze this video" message={state.error} />
      </div>
    );

  const { video, summary, by_language: byLanguage, comments } = state.data;
  return (
    <div className="mt-12 grid gap-12">
      <VideoHeader video={video} summary={summary} />
      {summary.analyzed === 0 ? (
        <div className="grid gap-4">
          <ErrorNotice
            title="No comment could be analyzed"
            message={`Mizaj skipped all ${fmtInt(summary.fetched)} comments: ${Object.entries(summary.skipped)
              .filter(([, n]) => n > 0)
              .map(([key, n]) => `${fmtInt(n)} ${SKIP_REASONS[key]}`)
              .join("; ")}.`}
          />
        </div>
      ) : (
        <>
          <MoodStage summary={summary} comments={comments} />
          <LanguageSplit byLanguage={byLanguage} summary={summary} />
          <CommentExplorer comments={comments} />
        </>
      )}
    </div>
  );
}

function SingleResults({ state }) {
  if (state.status === "idle") return null;
  if (state.status === "loading")
    return (
      <div className="mt-10">
        <LoadingStage title="Reading your comment" note="Cleaning the text and scoring it with the model." />
      </div>
    );
  if (state.status === "error")
    return (
      <div className="mt-10">
        <ErrorNotice title="Could not check this comment" message={state.error} />
      </div>
    );
  return (
    <div className="mt-10">
      <SingleResult result={state.data} />
    </div>
  );
}
