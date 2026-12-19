import { useEffect, useState } from "react";
import { fetchOdiMatches, type OdiMatch } from "./api/odiMatchesApi";
import { MatchesTable } from "./components/MatchesTable";

type MatchesLoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "loaded"; matches: OdiMatch[] };

export function OdiMatchesPage() {
  const [state, setState] = useState<MatchesLoadState>({ status: "loading" });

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
