import React, { useMemo } from "react";
import { ArrowDataComparer } from "../../common/ArrowDataComparer";
import "./BattingStyleJSX.scss";
import { config } from "../../../../configs";
import engToHiJson from "../../../../data/StaticData/englishToHindi.json";

interface BattingStyleJSXProps {
  player1Name: string;
  player2Name: string;
  battingStyle1: string;
  battingStyle2: string;
}

export const BattingStyleJSX: React.FC<BattingStyleJSXProps> = ({
  player1Name,
  player2Name,
  battingStyle1,
  battingStyle2,
}) => {
  const cricketPositions = (engToHiJson as any)["cricket-positions"];

  const isPlayer1RightHand = battingStyle1?.toLowerCase().includes("right");
  const isPlayer2RightHand = battingStyle2?.toLowerCase().includes("right");

  return (
    <div className="batting-style-container-wrapper">
      {/* Arrow Data Comparer - Middle */}
      <div className="batting-comparer-section">
        <div className="arrow-tail-wrapper">
          {/* Left tail image */}
          <img
            src={
              isPlayer1RightHand
                ? "/images/right-hand-batsman.png"
                : "/images/left-hand-batsman.png"
            }
            alt="Player 1 batting stance"
            className="arrow-tail-image left-tail"
          />

          <ArrowDataComparer
            className="data batting-style-container"
            dataName={
              config.language === "hindi"
                ? "बल्लेबाजी का अंदाज"
                : "Batting Style"
            }
            data1Text={
              config.language === "hindi"
                ? cricketPositions[battingStyle1] ||
                  "not found"
                : battingStyle1
            }
            data2Text={
              config.language === "hindi"
                ? cricketPositions[battingStyle2] ||
                  cricketPositions[battingStyle2?.replace("bat", "Bat")] ||
                  battingStyle2
                : battingStyle2
            }
            headWidth={90}
            tailWidth={400}
            speechText={
              config.language === "hindi"
                ? `बल्लेबाजी का अंदाज: ${player1Name}, ${
                    cricketPositions[battingStyle1] ||
                    "not found"
                  }, ${player2Name}, ${
                    cricketPositions[battingStyle2] ||
                    cricketPositions[battingStyle2?.replace("bat", "Bat")] ||
                    battingStyle2
                  }`
                : `Batting Style: ${player1Name}, ${battingStyle1
                    ?.toLowerCase()
                    ?.replace("bat", "bet")}, ${player2Name}, ${battingStyle2
                    ?.toLowerCase()
                    ?.replace("bat", "bet")}`
            }
          />

          {/* Right tail image */}
          <img
            src={
              isPlayer2RightHand
                ? "/images/right-hand-batsman.png"
                : "/images/left-hand-batsman.png"
            }
            alt="Player 2 batting stance"
            className="arrow-tail-image right-tail"
          />
        </div>
      </div>
    </div>
  );
};
