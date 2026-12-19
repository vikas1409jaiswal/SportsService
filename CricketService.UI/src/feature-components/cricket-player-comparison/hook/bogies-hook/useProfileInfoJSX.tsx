import { ArrowDataComparer } from "../../common/ArrowDataComparer";
import { CricketPlayerResponse } from "../useFetchPlayerAllMatches";
import { useMemo } from "react";
import playersRolesInfo from "../../../common/players-roles-info.json";
import { BattingStyleJSX } from "./BattingStyleJSX";
import { config } from '../../../../configs';

const useProfileInfoJSX = (
  player1Data: CricketPlayerResponse,
  player2Data: CricketPlayerResponse
): JSX.Element[] => {
  const { playingRole: playingRole1, battingStyle: battingStyle1, bowlingStyle: bowlingStyle1 } = useMemo(() => {
    const match = playersRolesInfo.find(
      (p) => p.playerHref && player1Data?.playerHref && p.playerHref === player1Data?.playerHref
    );
    return {
      playingRole: match?.playingRole || "",
      battingStyle: match?.battingStyle || "",
      bowlingStyle: match?.bowlingStyle || "",
    };
  }, [player1Data?.playerHref]);

  const { playingRole: playingRole2, battingStyle: battingStyle2, bowlingStyle: bowlingStyle2 } = useMemo(() => {
    const match = playersRolesInfo.find(
      (p) => p.playerHref && player2Data?.playerHref && p.playerHref === player2Data?.playerHref
    );
    return {
      playingRole: match?.playingRole || "",
      battingStyle: match?.battingStyle || "",
      bowlingStyle: match?.bowlingStyle || "",
    };
  }, [player2Data?.playerHref]);

  const profileInfoBogies = [
    <ArrowDataComparer
      className="data age-container"
      dataName={config.language === 'hindi' ? 'उम्र' : 'Age'}
      data1Text={player1Data?.age?.replace("y", config.language === 'hindi' ? ' वर्ष' : 'years')?.replace("d", config.language === 'hindi' ? ' दिन' : 'days')}
      data2Text={player2Data?.age?.replace("y", config.language === 'hindi' ? ' वर्ष' : 'years')?.replace("d", config.language === 'hindi' ? ' दिन' : 'days')}
      headWidth={90}
      tailWidth={400}
      speechText={
        config.language === 'hindi'
          ? `${player1Data?.fullName}, उम्र, ${player1Data?.age.split("y ")[0]} वर्ष, ${player2Data?.fullName}, उम्र, ${player2Data?.age.split("y ")[0]} वर्ष`
          : `${player1Data?.fullName}, Age, ${player1Data?.age.split("y ")[0]} years, ${player2Data?.fullName}, Age ${player2Data?.age.split("y ")[0]} years`
      }
    />,
    <BattingStyleJSX
      player1Name={player1Data?.fullName}
      player2Name={player2Data?.fullName}
      battingStyle1={battingStyle1}
      battingStyle2={battingStyle2}
    />,
    // <ArrowDataComparer
    //   className="data bowling-style-container"
    //   dataName="Bowling Style"
    //   data1Text={bowlingStyle1}
    //   data2Text={bowlingStyle2}
    //   headWidth={90}
    //   tailWidth={400}
    //   speechText={`Bowling Style: ${player1Data?.fullName}, ${bowlingStyle1?.toLowerCase()}, ${player2Data?.fullName}, ${bowlingStyle2?.toLowerCase()}`}
    // />,
    // <ArrowDataComparer
    //   className="data playing-role-container"
    //   dataName="Playing Role"
    //   data1Text={playingRole1}
    //   data2Text={playingRole2}
    //   headWidth={90}
    //   tailWidth={400}
    //   speechText={`Playing Role: ${player1Data?.fullName}, ${playingRole1?.toLowerCase()}, ${player2Data?.fullName}, ${playingRole2?.toLowerCase()}`}
    // />,
  ];
  return profileInfoBogies;
};

export default useProfileInfoJSX;
