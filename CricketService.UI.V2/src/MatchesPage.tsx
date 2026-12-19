import { useEffect, useState } from "react";
import { fetchOdiMatches, type Match } from "./api/matches";
import { MatchesTable } from "./components/MatchesTable";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "loaded"; matches: Match[] };

export function MatchesPage() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetchOdiMatches(controller.signal).then(
      (matches) => setState({ status: "loaded", matches }),
      () => {
        if (!controller.signal.aborted) setState({ status: "error" });
      },
    );
    return () => controller.abort();
  }, []);

  if (state.status === "loading") return <p className="message">Loading...</p>;
  if (state.status === "error") return <p className="message">Error loading matches.</p>;
  return <MatchesTable title="ODI International Matches" matches={state.matches} />;
}
