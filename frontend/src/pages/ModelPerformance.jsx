import { useEffect, useState } from "react";
import ErrorNotice from "../components/ErrorNotice";
import SegmentedControl from "../components/SegmentedControl";
import {
  ClassBars, ConfusionMatrix, ModelComparison, ScoreBars, TopTerms, TrainingDetails, comparisonNote, matrixInsight,
} from "../components/PerformanceParts";
import { LANGUAGES, SENTIMENT, fmtInt, ratioPct } from "../lib/sentiment";
import { errorMessage, modelInfo, modelMetrics } from "../services/api";

function Section({ id, title, intro, children }) {
  return (
    <section aria-labelledby={id} className="border-t pt-10 rule">
      <h2 id={id} className="display text-3xl font-extrabold">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-slate">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function ModelPerformance() {
  const [state, setState] = useState({ status: "loading" });
  const [language, setLanguage] = useState("english");

  useEffect(() => {
    let alive = true;
    Promise.all([modelMetrics(), modelInfo()])
      .then(([metrics, info]) => alive && setState({ status: "done", metrics, info }))
      .catch((error) => alive && setState({ status: "error", error: errorMessage(error) }));
    return () => { alive = false; };
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-5 pb-20 pt-10 lg:pt-16">
      <h1 className="display text-[2.9rem] font-extrabold leading-[0.95] sm:text-6xl lg:text-7xl">How well does it work?</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate sm:text-xl">
        These scores come from comments the model never saw while it was learning, so they are a fair guide to what you can expect.
      </p>

      {state.status === "loading" && <p role="status" className="mt-10 text-slate">Loading the results...</p>}
      {state.status === "error" && <div className="mt-10"><ErrorNotice title="Could not load the results" message={state.error} /></div>}
      {state.status === "done" && <Results metrics={state.metrics} info={state.info} language={language} onLanguage={setLanguage} />}
    </main>
  );
}

function Results({ metrics, info, language, onLanguage }) {
  const block = metrics.languages[language];
  const m = block.metrics;
  const totals = m.confusion_matrix.map((row) => row.reduce((a, b) => a + b, 0));
  const majority = Math.max(...totals) / totals.reduce((a, b) => a + b, 0);
  const { wrong, neutralShare } = matrixInsight(m.confusion_matrix);
  const model = metrics.deployed_model;

  return (
    <div className="mt-10 grid gap-12">
      <SegmentedControl label="Language" options={LANGUAGES} value={language} onChange={onLanguage} />

      <section aria-label="Scores" className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <p className="text-slate">{model} on {fmtInt(m.test_samples)} unseen {LANGUAGES.find((l) => l.value === language).label} comments</p>
          <p className="display mt-1 text-7xl font-extrabold sm:text-8xl" data-testid="accuracy">{ratioPct(m.accuracy)}</p>
          <p className="mt-1 text-xl font-semibold">of comments got the same mood a person gave them</p>
          <dl className="mt-6 grid max-w-md grid-cols-2 gap-x-6 gap-y-4">
            <div><dt className="text-sm text-slate">Macro F1</dt><dd className="text-2xl font-bold">{ratioPct(m.f1_macro)}</dd></div>
            <div><dt className="text-sm text-slate">Cross-validated F1 (5 folds)</dt><dd className="text-2xl font-bold">{m.cv_macro_f1_train == null ? "n/a" : ratioPct(m.cv_macro_f1_train)}</dd></div>
          </dl>
        </div>
        <ScoreBars accuracy={m.accuracy} majority={majority} />
      </section>

      <Section id="matrix" title="Where it gets confused" intro="Numbers on the diagonal are correct. Everything else is a mistake.">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <ConfusionMatrix matrix={m.confusion_matrix} labels={m.class_labels} />
          <p className="max-w-sm text-lg leading-relaxed">
            Of {fmtInt(wrong)} wrong answers, <strong style={{ color: SENTIMENT.Neutral.ink }}>{ratioPct(neutralShare, 0)}</strong> involve Neutral.
            Telling a positive or negative comment from a neutral one is the hard part, even for people.
          </p>
        </div>
      </Section>

      <Section id="classes" title="Mood by mood" intro="Precision: when the model says a mood, how often is it right. Recall: of all comments with that mood, how many it finds.">
        <ClassBars report={m.classification_report} labels={m.class_labels} />
      </Section>

      <Section id="compare" title={`Why ${model}`} intro="Three models were trained on exactly the same comments. The app uses the one marked below.">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-start">
          <ModelComparison comparison={block.comparison} />
          <p className="text-lg leading-relaxed">{comparisonNote(block.comparison)}</p>
        </div>
      </Section>

      <Section id="terms" title="Words it listens to" intro="The words with the strongest pull toward each mood. Offensive words are partly hidden.">
        <TopTerms terms={block.top_terms} />
      </Section>

      <Section id="training" title="Data and training">
        <TrainingDetails dataset={block.dataset} bestParams={block.best_params} detector={metrics.language_detector} metadata={info} />
      </Section>

      <Section id="limits" title="What to keep in mind">
        <ul className="grid max-w-3xl gap-3 text-lg leading-relaxed">
          <li>About {ratioPct(1 - m.accuracy, 0)} of comments get a different mood than a person gave them, so one comment can be wrong. Hundreds of comments give a steadier picture.</li>
          <li>The models read words, not tone. Sarcasm and long sentences with mixed feelings are easy to get wrong.</li>
          <li>Human labels in the training data do not always agree with each other, which caps how high the score can go.</li>
        </ul>
      </Section>
    </div>
  );
}
