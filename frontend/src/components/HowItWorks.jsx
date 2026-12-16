const STEPS = [
  { n: 1, color: "var(--color-neg)", title: "Paste a link", text: "Add a YouTube video link, or type one comment of your own." },
  { n: 2, color: "var(--color-neu)", title: "Language is detected", text: "Every comment is read as English, Roman Urdu or a mix of both. There is nothing to choose." },
  { n: 3, color: "var(--color-pos)", title: "See the mood", text: "Get the share of positive, neutral and negative comments, and read every one of them." },
];

export default function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="mt-16">
      <h2 id="how-title" className="display text-3xl font-extrabold sm:text-4xl">How it works</h2>
      <ol className="mt-6 grid gap-8 border-t pt-8 rule sm:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.n} className="flex gap-4">
            <span className="display flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl font-extrabold text-ink" style={{ background: step.color }}>
              {step.n}
            </span>
            <div>
              <h3 className="text-xl font-bold">{step.title}</h3>
              <p className="mt-1 text-slate">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
