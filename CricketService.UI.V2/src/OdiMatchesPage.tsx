import { useEffect, useState } from "react";
import { fetchOdiMatches, type OdiMatch } from "./api/odiMatchesApi";
import { MatchScorecardDialog } from "./components/MatchScorecardDialog";
import { MatchesTable } from "./components/MatchesTable";

type MatchesLoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "loaded"; matches: OdiMatch[] };

interface ScorecardTarget {
  match: OdiMatch;
  openerButton: HTMLButtonElement;
}

export function OdiMatchesPage() {
  const [loadState, setLoadState] = useState<MatchesLoadState>({ status: "loading" });
  const [scorecardTarget, setScorecardTarget] = useState<ScorecardTarget | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchOdiMatches(controller.signal).then(
      (matches) => setLoadState({ status: "loaded", matches }),
      () => {
        if (!controller.signal.aborted) setLoadState({ status: "error" });
      },
    );
    return () => controller.abort();
  }, []);

  function handleOpenScorecard(match: OdiMatch, openerButton: HTMLButtonElement) {
    setScorecardTarget({ match, openerButton });
  }

  function handleCloseScorecard() {
    setScorecardTarget(null);
  }

  return (
    <div className="page">
      <header className="app-header">
        <span className="app-name">Cricket Service</span>
        <h1>ODI International Matches</h1>
      </header>
      <main className="card">
        {loadState.status === "loading" && <p className="message">Loading...</p>}
        {loadState.status === "error" && <p className="message">Error loading matches.</p>}
        {loadState.status === "loaded" && (
          <MatchesTable matches={loadState.matches} onOpenScorecard={handleOpenScorecard} />
        )}
      </main>
      {scorecardTarget && (
        <MatchScorecardDialog
          match={scorecardTarget.match}
          openerButton={scorecardTarget.openerButton}
          onClose={handleCloseScorecard}
        />
      )}
    </div>
  );
}
