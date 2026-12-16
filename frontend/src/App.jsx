import { useState } from "react";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import ModelPerformance from "./pages/ModelPerformance";

export default function App() {
  const [page, setPage] = useState("analyze");
  return (
    <div className="min-h-screen">
      <Navbar page={page} onPage={setPage} />
      {/* The analyzer stays mounted so its results are still there when you come back. */}
      <div hidden={page !== "analyze"}>
        <Dashboard />
      </div>
      {page === "performance" && <ModelPerformance />}
      <footer className="mx-auto max-w-6xl px-5 pb-10 text-sm text-slate">
        <p className="max-w-2xl border-t pt-5 rule">
          SentiMind is a student machine learning project. Results are estimates from a classifier, so read them as a rough mood and not as a verdict. The Model performance page shows how often it is right.
        </p>
      </footer>
    </div>
  );
}
