import { useState } from "react";
import type { InternationalMatch } from "../api/internationalMatchesApi";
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
  const totalPages = getPageCount(matches.length, pageSize);
  const visibleMatches = getPageItems(matches, pageIndex, pageSize);
  const isFirstPage = pageIndex === 0;
  const isLastPage = pageIndex >= totalPages - 1;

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
      <p className="match-count">
        {matches.length} {matches.length === 1 ? "match" : "matches"}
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
