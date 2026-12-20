import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { getMatchesQueryOptions } from "./api/internationalMatchesApi";
import { TeamSummaryTable } from "./components/TeamSummaryTable";
import type { CricketFormatSettings } from "./cricketFormats";
import { buildTeamSummaryRows } from "./teamSummary";

const RECORD_TABS = ["Team Records"] as const;

interface InternationalRecordsPageProps {
  format: CricketFormatSettings;
}

export function InternationalRecordsPage({ format }: InternationalRecordsPageProps) {
  const [activeTab, setActiveTab] = useState<(typeof RECORD_TABS)[number]>("Team Records");
  const matchesQuery = useQuery(getMatchesQueryOptions(format));
  const teamSummaryRows = useMemo(
    () => (matchesQuery.data ? buildTeamSummaryRows(matchesQuery.data) : []),
    [matchesQuery.data],
  );

  const isLoading = matchesQuery.isPending || matchesQuery.isFetching;
  const hasFailed = matchesQuery.isError && !matchesQuery.isFetching;

  return (
    <>
      <h1 className="page-title">{format.recordsTitle}</h1>
      <div className="sub-tabs" role="tablist" aria-label="Record types">
        {RECORD_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`records-tab-${tab.replace(/\s+/g, "-").toLowerCase()}`}
            aria-selected={tab === activeTab}
            className={tab === activeTab ? "sub-tab sub-tab-active" : "sub-tab"}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>
      {activeTab === "Team Records" && (
        <div role="tabpanel" aria-labelledby="records-tab-team-records">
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
        </div>
      )}
    </>
  );
}
