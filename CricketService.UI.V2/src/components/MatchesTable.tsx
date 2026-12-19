import { useState } from "react";
import type { OdiMatch } from "../api/odiMatchesApi";
import { getPageCount, getPageItems } from "../pagination";

interface MatchesTableProps {
  title: string;
  matches: readonly OdiMatch[];
  pageSize?: number;
}

export function MatchesTable({ title, matches, pageSize = 12 }: MatchesTableProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const totalPages = getPageCount(matches.length, pageSize);
  const visibleMatches = getPageItems(matches, pageIndex, pageSize);
  const isFirstPage = pageIndex === 0;
  const isLastPage = pageIndex >= totalPages - 1;

  return (
    <section className="matches">
      <h2>{title}</h2>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Match</th>
              <th>Venue</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {visibleMatches.length > 0 ? (
              visibleMatches.map((match) => (
                <tr key={match.matchUuid}>
                  <td>{match.matchDate}</td>
                  <td>{match.matchTitle}</td>
                  <td>{match.venue}</td>
                  <td>{match.result}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="empty">
                  No data found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="pager">
        <button type="button" onClick={() => setPageIndex(0)} disabled={isFirstPage}>
          First
        </button>
        <button type="button" onClick={() => setPageIndex(pageIndex - 1)} disabled={isFirstPage}>
          Prev
        </button>
        <span>
          Page {pageIndex + 1} of {totalPages}
        </span>
        <button type="button" onClick={() => setPageIndex(pageIndex + 1)} disabled={isLastPage}>
          Next
        </button>
        <button type="button" onClick={() => setPageIndex(totalPages - 1)} disabled={isLastPage}>
          Last
        </button>
      </div>
    </section>
  );
}
