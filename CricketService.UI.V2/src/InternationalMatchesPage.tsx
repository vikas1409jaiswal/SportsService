import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getMatchesQueryOptions, type InternationalMatch } from "./api/internationalMatchesApi";
import { MatchScorecardDialog } from "./components/MatchScorecardDialog";
import { MatchesTable } from "./components/MatchesTable";
import type { CricketFormatSettings } from "./cricketFormats";

interface ScorecardTarget {
  match: InternationalMatch;
  openerButton: HTMLButtonElement;
}

interface InternationalMatchesPageProps {
  format: CricketFormatSettings;
}

export function InternationalMatchesPage({ format }: InternationalMatchesPageProps) {
  const matchesQuery = useQuery(getMatchesQueryOptions(format));
  const [scorecardTarget, setScorecardTarget] = useState<ScorecardTarget | null>(null);

  // Loading covers the first load, restoring the saved copy, and a refresh. After a failed refresh the old data
  // stays in the cache, but the page shows the error.
  const isLoading = matchesQuery.isPending || matchesQuery.isFetching;
  const hasFailed = matchesQuery.isError && !matchesQuery.isFetching;

  function handleRefresh() {
    void matchesQuery.refetch();
  }

  function handleOpenScorecard(match: InternationalMatch, openerButton: HTMLButtonElement) {
    setScorecardTarget({ match, openerButton });
  }

  function handleCloseScorecard() {
    setScorecardTarget(null);
  }

  return (
    <>
      <h1 className="page-title">{format.matchesTitle}</h1>
      <section className="card">
        {isLoading && <p className="message">Loading...</p>}
        {!isLoading && (
          <div className="refresh-row">
            <button type="button" className="button button-small" onClick={handleRefresh}>
              Refresh
            </button>
            {matchesQuery.data && !hasFailed && (
              <span className="muted">Updated {new Date(matchesQuery.dataUpdatedAt).toLocaleString()}</span>
            )}
          </div>
        )}
        {hasFailed && <p className="message">Error loading matches.</p>}
        {matchesQuery.data && !hasFailed && !isLoading && (
          <MatchesTable
            matches={matchesQuery.data}
            numberColumnLabel={format.numberColumnLabel}
            onOpenScorecard={handleOpenScorecard} />
        )}
      </section>
      {scorecardTarget && (
        <MatchScorecardDialog
          match={scorecardTarget.match}
          openerButton={scorecardTarget.openerButton}
          onClose={handleCloseScorecard}
        />
      )}
    </>
  );
}
