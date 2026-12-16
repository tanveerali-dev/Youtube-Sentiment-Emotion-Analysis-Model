export default function ErrorNotice({ title = "That did not work", message }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex gap-3 rounded-2xl border border-neg/40 bg-neg/10 px-4 py-3 text-ink">
      <span aria-hidden="true" className="mt-1 h-3 w-3 shrink-0 rounded-full bg-neg" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-[0.95rem] text-slate">{message}</p>
      </div>
    </div>
  );
}
