import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { odiMatchesQueryOptions } from "./api/odiMatchesApi";
import { TeamSummaryTable } from "./components/TeamSummaryTable";
import { buildTeamSummaryRows } from "./teamSummary";

export function CricketRecordsPage() {
  const matchesQuery = useQuery(odiMatchesQueryOptions);
  const teamSummaryRows = useMemo(
    () => (matchesQuery.data ? buildTeamSummaryRows(matchesQuery.data) : []),
    [matchesQuery.data],
  );

  const isLoading = matchesQuery.isPending || matchesQuery.isFetching;
  const hasFailed = matchesQuery.isError && !matchesQuery.isFetching;

  return (
    <>
      <h1 className="page-title">Cricket Records</h1>
      {isLoading && (
        <section className="card">
          <p className="message">Loading...</p>
        </section>
      )}
      {hasFailed && (
        <section className="card">
          <p className="message">Error loading team summary.</p>
        </section>
      )}
      {!isLoading && !hasFailed && matchesQuery.data && <TeamSummaryTable rows={teamSummaryRows} />}
    </>
  );
}
