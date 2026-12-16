import Crowd, { decorativeItems } from "./Crowd";

const dots = decorativeItems(120);

export default function LoadingStage({ title, note }) {
  return (
    <section role="status" aria-live="polite" className="on-ink overflow-hidden rounded-[2rem] bg-ink p-6 text-white sm:p-10">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        <div>
          <h2 className="display text-4xl font-extrabold sm:text-5xl">{title}</h2>
          <p className="mt-3 max-w-sm text-white/70">{note}</p>
        </div>
        <Crowd items={dots} rows={8} decorative loading />
      </div>
    </section>
  );
}
