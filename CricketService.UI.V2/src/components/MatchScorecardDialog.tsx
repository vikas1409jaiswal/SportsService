import { useEffect, useMemo, useRef, type MouseEvent } from "react";
import { readMatchScorecard, type InternationalMatch } from "../api/internationalMatchesApi";
import { InningsScorecard } from "./InningsScorecard";

interface MatchScorecardDialogProps {
  match: InternationalMatch;
  /** The button that opened the dialog; focus goes back to it on close. */
  openerButton: HTMLButtonElement | null;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR = "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])";
const TITLE_ID = "match-scorecard-title";

function joinNonEmpty(parts: readonly string[], separator: string): string {
  return parts.filter((part) => part.trim() !== "").join(separator);
}

export function MatchScorecardDialog({ match, openerButton, onClose }: MatchScorecardDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const didPressStartInsideDialogRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  const scorecard = useMemo(() => readMatchScorecard(match), [match]);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusableElements = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (!firstElement || !lastElement) return;

      if (!dialogRef.current.contains(document.activeElement)) {
        event.preventDefault();
        firstElement.focus();
      } else if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      openerButton?.focus();
    };
  }, [openerButton]);

  /** Ignores a click that ends on the backdrop after a text selection started inside the dialog. */
  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    const didPressStartInside = didPressStartInsideDialogRef.current;
    didPressStartInsideDialogRef.current = false;
    if (event.target === event.currentTarget && !didPressStartInside) onClose();
  }

  const matchLine = scorecard
    ? joinNonEmpty([scorecard.matchNumber, match.matchDate, match.venue], " · ")
    : joinNonEmpty([match.matchDate, match.venue], " · ");
  const seriesLine = scorecard ? joinNonEmpty([scorecard.series, scorecard.season], " · ") : "";

  return (
    <div className="dialog-backdrop" onClick={handleBackdropClick}>
      <div
        ref={dialogRef}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        tabIndex={-1}
        onMouseDown={() => {
          didPressStartInsideDialogRef.current = true;
        }}
      >
        <header className="dialog-header">
          <div>
            <h2 id={TITLE_ID}>{match.matchTitle}</h2>
            {matchLine && <p className="dialog-meta">{matchLine}</p>}
            {seriesLine && <p className="dialog-meta">{seriesLine}</p>}
            {match.result && <p className="dialog-result">{match.result}</p>}
          </div>
          <button ref={closeButtonRef} type="button" className="button" onClick={onClose}>
            Close
          </button>
        </header>

        <div className="dialog-body">
          {scorecard === null ? (
            <p className="message">Scorecard not available for this match.</p>
          ) : (
            <>
              <dl className="match-info">
                {scorecard.tossDecision && (
                  <div>
                    <dt>Toss</dt>
                    <dd>{scorecard.tossDecision}</dd>
                  </div>
                )}
                {scorecard.playerOfTheMatchName && (
                  <div>
                    <dt>Player of the match</dt>
                    <dd>{scorecard.playerOfTheMatchName}</dd>
                  </div>
                )}
                {scorecard.umpires.length > 0 && (
                  <div>
                    <dt>Umpires</dt>
                    <dd>{scorecard.umpires.join(", ")}</dd>
                  </div>
                )}
              </dl>
              {scorecard.innings.map((innings, inningsIndex) => (
                <InningsScorecard key={`${innings.teamName}-${inningsIndex}`} innings={innings} />
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
