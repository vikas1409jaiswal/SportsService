import { ArrowDataComparer } from "../../common/ArrowDataComparer";
import { BattingStatistics } from "../../../../components/CricketComponents/CricketPlayerInfoFetch/useCustomPlayerInfo";
import React, { useEffect } from "react";
import { speakText, SpeechLanguage } from "../../../../components/common/SpeakText";
import StaggeredText from "../../../../components/common/StaggeredText";
import { battingComparisonSpeech } from "./speechBattingComparison";
import { config } from '../../../../configs';
import { getLabelWithCulture } from "../../../../utils/ReusableFuctions";

type FeedData = {
  dataName: string;
  data1Text: string;
  data2Text: string;
  speechText: string;
};

const useBattingStatsJSX = (
  player1Name: string,
  player2Name: string,
  player1AddData: BattingStatistics,
  player2AddData: BattingStatistics,
  BattingStatsHeader: React.FC
): JSX.Element[] => {

  const player1NameWithCulture = getLabelWithCulture(player1Name?.toLowerCase(), "players");
  const player2NameWithCulture = getLabelWithCulture(player2Name?.toLowerCase(), "players");

  const feedBattingStatsData: FeedData[] = [
    {
      dataName: getLabelWithCulture("Matches"),
      data1Text: player1AddData?.matches.toString() ?? "",
      data2Text: player2AddData?.matches.toString() ?? "",
      speechText: battingComparisonSpeech["matches-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.matches ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.matches ?? 0 }
      ),
    },
    {
      dataName: getLabelWithCulture("Runs"),
      data1Text: player1AddData?.runs.toString() ?? "",
      data2Text: player2AddData?.runs.toString() ?? "",
      speechText: battingComparisonSpeech["runs-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.runs ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.runs ?? 0 }
      ),
    },
    {
      dataName: getLabelWithCulture("Hundreds"),
      data1Text: player1AddData?.centuries.toString() ?? "",
      data2Text: player2AddData?.centuries.toString() ?? "",
      speechText: battingComparisonSpeech["centuries-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.centuries ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.centuries ?? 0 }
      ),
    },
    {
      dataName: getLabelWithCulture("Fifties"),
      data1Text: player1AddData?.halfCenturies.toString() ?? "",
      data2Text: player2AddData?.halfCenturies.toString() ?? "",
      speechText: battingComparisonSpeech["fifties-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.halfCenturies ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.halfCenturies ?? 0 }
      ),
    },
    {
      dataName: getLabelWithCulture("Not Outs"),
      data1Text: player1AddData?.notOut?.toString() ?? "",
      data2Text: player2AddData?.notOut?.toString() ?? "",
      speechText: battingComparisonSpeech["not-outs-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.notOut ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.notOut ?? 0 }
      ),
    },
    {
      dataName: getLabelWithCulture("Ducks"),
      data1Text: player1AddData?.ducks?.toString() ?? "",
      data2Text: player2AddData?.ducks?.toString() ?? "",
      speechText: battingComparisonSpeech["ducks-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.ducks ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.ducks ?? 0 }
      ),
    },
    {
      dataName: getLabelWithCulture("Fours"),
      data1Text: player1AddData?.fours.toString() ?? "",
      data2Text: player2AddData?.fours.toString() ?? "",
      speechText: battingComparisonSpeech["fours-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.fours ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.fours ?? 0 }
      ),
    },
    {
      dataName: getLabelWithCulture("Sixes"),
      data1Text: player1AddData?.sixes.toString() ?? "",
      data2Text: player2AddData?.sixes.toString() ?? "",
      speechText: battingComparisonSpeech["sixes-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.sixes ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.sixes ?? 0 }
      ),
    },
    {
      dataName: getLabelWithCulture("Highest Score"),
      data1Text: player1AddData?.highestScore ?? "",
      data2Text: player2AddData?.highestScore ?? "",
      speechText: battingComparisonSpeech["highest-score-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.highestScore ?? "0" },
        { playerName: player2NameWithCulture, value: player2AddData?.highestScore ?? "0" }
      ),
    },
    {
      dataName: getLabelWithCulture("Average"),
      data1Text: player1AddData?.average?.toString() ?? "",
      data2Text: player2AddData?.average?.toString() ?? "",
      speechText: battingComparisonSpeech["average-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.average ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.average ?? 0 }
      ),
    },
    {
      dataName: getLabelWithCulture("Strike Rate"),
      data1Text: player1AddData?.strikeRate?.toString() ?? "",
      data2Text: player2AddData?.strikeRate?.toString() ?? "",
      speechText: battingComparisonSpeech["strike-rate-comparison-speech"](
        { playerName: player1NameWithCulture, value: player1AddData?.strikeRate ?? 0 },
        { playerName: player2NameWithCulture, value: player2AddData?.strikeRate ?? 0 }
      ),
    },
  ];

  const battingStatsBogies = [
    <BattingStatsHeader />,
  ];

  for (let i = 0; i < feedBattingStatsData.length; i++) {
    battingStatsBogies.push(
      <div className="batting-stats">
       <BattingStatsHeader key="batting-header" />
        <ArrowDataComparer
          className="stats-data-container"
          dataName={feedBattingStatsData[i].dataName}
          data1Text={feedBattingStatsData[i].data1Text}
          data2Text={feedBattingStatsData[i].data2Text}
          headWidth={90}
          tailWidth={300}
          speechText={feedBattingStatsData[i].speechText}
        />
        <div></div>
      </div>
    );
  }
  return battingStatsBogies;
};

interface BattingStatsHeaderProps {
  selectedFormat: string;
  skipSpeech?: boolean;
}

export const BattingStatsHeader: React.FC<BattingStatsHeaderProps> = ({ selectedFormat, skipSpeech }) => {
  let formatLabel = '';
  if (selectedFormat === 'T20I') {
    formatLabel = getLabelWithCulture("T20 International");
  } else if (selectedFormat === 'ODI') {
    formatLabel = getLabelWithCulture("One Day International");
  } else if (selectedFormat === 'Test') {
    formatLabel = getLabelWithCulture("Test Match");
  }

  const statsLabel = getLabelWithCulture("Batting Statistics");

  useEffect(() => {
    let utterance: SpeechSynthesisUtterance | null | undefined;
    if (!skipSpeech) {
      if (config.language === 'hindi') {
        utterance = speakText(`आइए दोनों खिलाड़ियों के ${formatLabel?.replace("20", "twenty")} बैटिंग आँकड़ों की तुलना करें।`, SpeechLanguage.EnglishIndian);
      } else {
        utterance = speakText(`Let's compare batting stats of both players in ${formatLabel}.`, SpeechLanguage.EnglishIndian);
      }
    }
    return () => {
      if (utterance && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [skipSpeech, selectedFormat]);

  return (
    <div className="batting-stats-header-container" style={{ textAlign: "center" }}>
      <StaggeredText
        text={statsLabel}
        className="batting-stats-header"
        style={{ display: "inline-block" }}
      />
      {formatLabel && (
        <StaggeredText
          text={formatLabel}
          className="batting-stats-format-subheader"
          style={{ display: "inline-block" }}
        />
      )}
    </div>
  );
};

export default useBattingStatsJSX;
