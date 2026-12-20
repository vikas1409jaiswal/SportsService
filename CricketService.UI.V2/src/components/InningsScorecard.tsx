import type { InternationalInningsScorecard } from "../api/internationalMatchesApi";
import { formatCount, formatDecimal, getInningsTotalRuns, getInningsWickets } from "../scorecardMath";

interface InningsScorecardProps {
  innings: InternationalInningsScorecard;
}

export function InningsScorecard({ innings }: InningsScorecardProps) {
  const hasBatting = innings.batting.length > 0;

  return (
    <section className="innings">
      <header className="innings-header">
        <h3>{innings.teamName} innings</h3>
        {hasBatting && (
          <span className="innings-total">
            {getInningsTotalRuns(innings)} / {getInningsWickets(innings)}
          </span>
        )}
      </header>

      {!hasBatting ? (
        <p className="innings-unavailable">Scorecard not available</p>
      ) : (
        <>
          <div className="table-scroll" role="region" aria-label={`${innings.teamName} batting`} tabIndex={0}>
            <table className="scorecard-table">
              <thead>
                <tr>
                  <th>Batter</th>
                  <th>Dismissal</th>
                  <th className="number">R</th>
                  <th className="number">B</th>
                  <th className="number">M</th>
                  <th className="number">4s</th>
                  <th className="number">6s</th>
                  <th className="number">SR</th>
                </tr>
              </thead>
              <tbody>
                {innings.batting.map((row, rowIndex) => (
                  <tr key={`${row.batterName}-${rowIndex}`}>
                    <td>{row.batterName}</td>
                    <td className="muted">{row.dismissal}</td>
                    <td className="number">{formatCount(row.runs)}</td>
                    <td className="number">{formatCount(row.balls)}</td>
                    <td className="number">{formatCount(row.minutes)}</td>
                    <td className="number">{formatCount(row.fours)}</td>
                    <td className="number">{formatCount(row.sixes)}</td>
                    <td className="number">{formatDecimal(row.strikeRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className="innings-notes">
            {innings.extras !== "" && (
              <div>
                <dt>Extras</dt>
                <dd>{innings.extras}</dd>
              </div>
            )}
            {innings.didNotBat.length > 0 && (
              <div>
                <dt>Did not bat</dt>
                <dd>{innings.didNotBat.join(", ")}</dd>
              </div>
            )}
            {innings.fallOfWickets.length > 0 && (
              <div>
                <dt>Fall of wickets</dt>
                <dd>{innings.fallOfWickets.join(", ")}</dd>
              </div>
            )}
          </dl>

          <h4>Bowling</h4>
          <div className="table-scroll" role="region" aria-label={`${innings.teamName} bowling`} tabIndex={0}>
            <table className="scorecard-table">
              <thead>
                <tr>
                  <th>Bowler</th>
                  <th className="number">O</th>
                  <th className="number">M</th>
                  <th className="number">R</th>
                  <th className="number">W</th>
                  <th className="number">Wd</th>
                  <th className="number">Nb</th>
                  <th className="number">Econ</th>
                </tr>
              </thead>
              <tbody>
                {innings.bowling.map((row, rowIndex) => (
                  <tr key={`${row.bowlerName}-${rowIndex}`}>
                    <td>{row.bowlerName}</td>
                    <td className="number">{formatCount(row.overs)}</td>
                    <td className="number">{formatCount(row.maidens)}</td>
                    <td className="number">{formatCount(row.runs)}</td>
                    <td className="number">{formatCount(row.wickets)}</td>
                    <td className="number">{formatCount(row.wides)}</td>
                    <td className="number">{formatCount(row.noBalls)}</td>
                    <td className="number">{formatDecimal(row.economy)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
