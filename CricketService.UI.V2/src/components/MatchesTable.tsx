import { useState } from "react";
import type { Match } from "../api/matches";
import { pageCount, pageSlice } from "../paging";

interface MatchesTableProps {
  title: string;
  matches: readonly Match[];
  pageSize?: number;
}

export function MatchesTable({ title, matches, pageSize = 12 }: MatchesTableProps) {
  const [page, setPage] = useState(0);
  const pages = pageCount(matches.length, pageSize);
  const rows = pageSlice(matches, page, pageSize);
  const onFirst = page === 0;
  const onLast = page >= pages - 1;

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
            {rows.length > 0 ? (
              rows.map((match) => (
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
        <button type="button" onClick={() => setPage(0)} disabled={onFirst}>
          First
        </button>
        <button type="button" onClick={() => setPage(page - 1)} disabled={onFirst}>
          Prev
        </button>
        <span>
          Page {page + 1} of {pages}
        </span>
        <button type="button" onClick={() => setPage(page + 1)} disabled={onLast}>
          Next
        </button>
        <button type="button" onClick={() => setPage(pages - 1)} disabled={onLast}>
          Last
        </button>
      </div>
    </section>
  );
}
