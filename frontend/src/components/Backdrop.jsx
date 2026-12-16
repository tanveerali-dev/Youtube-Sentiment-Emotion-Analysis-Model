/** Big soft colour blobs (the three moods) that sit behind every page. Decoration only. */
export default function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="blob absolute -left-48 top-16 h-[34rem] w-[34rem] rounded-full bg-neu/35 blur-3xl" />
      <div className="blob absolute -right-44 top-[22rem] h-[32rem] w-[32rem] rounded-full bg-pos/25 blur-3xl" style={{ animationDelay: "-5s" }} />
      <div className="blob absolute bottom-[-12rem] left-[30%] h-[30rem] w-[30rem] rounded-full bg-neg/20 blur-3xl" style={{ animationDelay: "-9s" }} />
    </div>
  );
}
