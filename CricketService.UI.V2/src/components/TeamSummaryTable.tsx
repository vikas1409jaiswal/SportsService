import { useState } from "react";
import {
  formatSpan,
  formatWinLossRatio,
  formatWinPercentage,
  type TeamSummaryRow,
} from "../teamSummary";

interface TeamSummaryTableProps {
  rows: TeamSummaryRow[];
}

const NUMBER_COLUMN_NAMES = ["Span", "Mat", "Won", "Lost", "Tied", "Tie+W", "Tie+L", "NR", "W/L", "%W"];

export function TeamSummaryTable({ rows }: TeamSummaryTableProps) {
  const [isOpen, setIsOpen] = useState(true);

  function handleToggle() {
    setIsOpen((wasOpen) => !wasOpen);
  }

  return (
    <section className="card team-summary">
      <h2 className="section-title">
        <button
          type="button"
          className="section-toggle"
          aria-expanded={isOpen}
          aria-controls="team-summary-body"
          onClick={handleToggle}
        >
          <span>Team Summary</span>
          <span aria-hidden="true">{isOpen ? "▾" : "▸"}</span>
        </button>
      </h2>
      <div id="team-summary-body" hidden={!isOpen}>
        <div className="table-scroll">
          <table className="team-summary-table">
            <thead>
              <tr>
                <th scope="col">Team</th>
                {NUMBER_COLUMN_NAMES.map((columnName) => (
                  <th key={columnName} scope="col" className="number">
                    {columnName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.teamName}>
                  <td className="nowrap">{row.teamName}</td>
                  <td className="number nowrap">{formatSpan(row)}</td>
                  <td className="number">{row.matches}</td>
                  <td className="number">{row.won}</td>
                  <td className="number">{row.lost}</td>
                  <td className="number">{row.tied}</td>
                  <td className="number">{row.tieWon}</td>
                  <td className="number">{row.tieLost}</td>
                  <td className="number">{row.noResult}</td>
                  <td className="number">{formatWinLossRatio(row)}</td>
                  <td className="number">{formatWinPercentage(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
