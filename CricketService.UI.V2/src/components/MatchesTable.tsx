import { useMemo, useState } from "react";
import type { InternationalMatch } from "../api/internationalMatchesApi";
import {
  EMPTY_MATCH_FILTERS,
  filterMatches,
  getFilterOptions,
  isMatchFilterActive,
  type MatchFilters,
} from "../matchFilters";
import { downloadMatchPdf } from "../matchPdf";
import { getPageCount, getPageItems } from "../pagination";

interface MatchesTableProps {
  matches: readonly InternationalMatch[];
  pageSize?: number;
  /** Heading of the match number column, e.g. `ODI No.`. */
  numberColumnLabel: string;
  onOpenScorecard: (match: InternationalMatch, openerButton: HTMLButtonElement) => void;
  /** Downloads the PDF of one match. Replaceable in tests. */
  onDownloadPdf?: (match: InternationalMatch) => Promise<void>;
}

const COLUMN_COUNT = 7;

export function MatchesTable({
  matches,
  pageSize = 12,
  numberColumnLabel,
  onOpenScorecard,
  onDownloadPdf = downloadMatchPdf,
}: MatchesTableProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const [hasPdfError, setHasPdfError] = useState(false);
  const [filters, setFilters] = useState<MatchFilters>(EMPTY_MATCH_FILTERS);
  const filterOptions = useMemo(() => getFilterOptions(matches), [matches]);
  const filteredMatches = useMemo(() => filterMatches(matches, filters), [matches, filters]);
  const totalPages = getPageCount(filteredMatches.length, pageSize);
  const visibleMatches = getPageItems(filteredMatches, pageIndex, pageSize);
  const isFirstPage = pageIndex === 0;
  const isLastPage = pageIndex >= totalPages - 1;

  function handleFilterChange(name: keyof MatchFilters, value: string) {
    setFilters((current) => ({ ...current, [name]: value }));
    setPageIndex(0);
  }

  function handleClearFilters() {
    setFilters(EMPTY_MATCH_FILTERS);
    setPageIndex(0);
  }

  async function handleDownloadPdf(match: InternationalMatch) {
    try {
      await onDownloadPdf(match);
      setHasPdfError(false);
    } catch {
      setHasPdfError(true);
    }
  }

  return (
    <section className="matches">
      <form className="match-filters" aria-label="Filter matches" onSubmit={(event) => event.preventDefault()}>
        <label>
          Team 1
          <select value={filters.team1} onChange={(event) => handleFilterChange("team1", event.target.value)}>
            <option value="">All</option>
            {filterOptions.teams.map((team) => (
              <option key={team} value={team}>
                {team}
              </option>
            ))}
          </select>
        </label>
        <label>
          Team 2
          <select value={filters.team2} onChange={(event) => handleFilterChange("team2", event.target.value)}>
            <option value="">All</option>
            {filterOptions.teams.map((team) => (
              <option key={team} value={team}>
                {team}
              </option>
            ))}
          </select>
        </label>
        <label>
          Year
          <select value={filters.year} onChange={(event) => handleFilterChange("year", event.target.value)}>
            <option value="">All</option>
            {filterOptions.years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
        <label>
          No. from
          <input
            type="number"
            min={1}
            value={filters.numberFrom}
            onChange={(event) => handleFilterChange("numberFrom", event.target.value)}
          />
        </label>
        <label>
          No. to
          <input
            type="number"
            min={1}
            value={filters.numberTo}
            onChange={(event) => handleFilterChange("numberTo", event.target.value)}
          />
        </label>
        <label>
          Venue
          <input
            type="text"
            value={filters.venue}
            placeholder="Any venue"
            onChange={(event) => handleFilterChange("venue", event.target.value)}
          />
        </label>
        <button
          type="button"
          className="button button-small"
          onClick={handleClearFilters}
          disabled={!isMatchFilterActive(filters)}
        >
          Clear filters
        </button>
      </form>
      <p className="match-count">
        {filteredMatches.length} {filteredMatches.length === 1 ? "match" : "matches"}
        {filteredMatches.length !== matches.length && ` (of ${matches.length})`}
      </p>
      {hasPdfError && (
        <p className="message" role="alert">
          Could not create the PDF.
        </p>
      )}
      <div className="table-scroll table-scroll-tall" role="region" aria-label="Matches" tabIndex={0}>
        <table className="matches-table">
          <thead>
            <tr>
              <th className="nowrap">{numberColumnLabel}</th>
              <th className="nowrap">Date</th>
              <th>Match</th>
              <th>Venue</th>
              <th>Result</th>
              <th>Scorecard</th>
              <th>PDF</th>
            </tr>
          </thead>
          <tbody>
            {visibleMatches.length > 0 ? (
              visibleMatches.map((match) => (
                <tr key={match.matchUuid}>
                  <td className="nowrap">{match.matchNumber}</td>
                  <td className="nowrap">{match.matchDate}</td>
                  <td>{match.matchTitle}</td>
                  <td>{match.venue}</td>
                  <td>{match.result}</td>
                  <td>
                    <button
                      type="button"
                      className="button button-small"
                      onClick={(event) => onOpenScorecard(match, event.currentTarget)}
                    >
                      Scorecard
                    </button>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="button button-small"
                      aria-label={`PDF ${match.matchTitle}`}
                      onClick={() => void handleDownloadPdf(match)}
                    >
                      PDF
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={COLUMN_COUNT} className="empty">
                  No data found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="pager">
        <button type="button" className="button" onClick={() => setPageIndex(0)} disabled={isFirstPage}>
          First
        </button>
        <button type="button" className="button" onClick={() => setPageIndex(pageIndex - 1)} disabled={isFirstPage}>
          Prev
        </button>
        <span className="pager-status">
          Page {pageIndex + 1} of {totalPages}
        </span>
        <button type="button" className="button" onClick={() => setPageIndex(pageIndex + 1)} disabled={isLastPage}>
          Next
        </button>
        <button type="button" className="button" onClick={() => setPageIndex(totalPages - 1)} disabled={isLastPage}>
          Last
        </button>
      </div>
    </section>
  );
}
