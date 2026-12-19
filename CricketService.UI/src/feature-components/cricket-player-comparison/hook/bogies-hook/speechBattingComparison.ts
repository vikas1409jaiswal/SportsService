import { config } from '../../../../configs';

interface PlayerStat {
  playerName: string;
  value: number | string;
}

export const battingComparisonSpeech = {
  "strike-rate-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const sr1 = Number(player1.value);
    const sr2 = Number(player2.value);
    
    if (isNaN(sr1) || isNaN(sr2)) {
      return config.language === 'hindi'
        ? `स्ट्राइक रेट तुलना: ${player1.playerName}, ${player1.value}, ${player2.playerName}, ${player2.value}`
        : `Strike rate comparison: ${player1.playerName}, ${player1.value}, ${player2.playerName}, ${player2.value}`;
    }

    const difference = Math.abs(sr1 - sr2);
    const percentageDiff = ((difference / Math.min(sr1, sr2)) * 100).toFixed(1);

    if (Math.abs(sr1 - sr2) < 1) {
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} दोनों का स्ट्राइक रेट लगभग समान है ${sr1.toFixed(2)} और ${sr2.toFixed(2)}। यह बहुत करीबी तुलना है!`
        : `Both ${player1.playerName} and ${player2.playerName} have nearly identical strike rates at ${sr1.toFixed(2)} and ${sr2.toFixed(2)} respectively. This is a very close comparison!`;
    }

    if (sr1 > sr2) {
      return config.language === 'hindi'
        ? `${player1.playerName} का स्ट्राइक रेट ${sr1.toFixed(2)} बेहतर है, जो ${player2.playerName} के ${sr2.toFixed(2)} से ${difference.toFixed(2)} अंक अधिक है। यह लगभग ${percentageDiff} प्रतिशत बेहतर है!`
        : `${player1.playerName} has a superior strike rate of ${sr1.toFixed(2)}, which is ${difference.toFixed(2)} points higher than ${player2.playerName}'s ${sr2.toFixed(2)}. That's approximately ${percentageDiff} percent better!`;
    } else {
      return config.language === 'hindi'
        ? `${player2.playerName} का ${sr2.toFixed(2)} स्ट्राइक रेट बेहतरीन है, जो ${player1.playerName} के ${sr1.toFixed(2)} से ${difference.toFixed(2)} अंक आगे है। यह लगभग ${percentageDiff} प्रतिशत बेहतर है!`
        : `${player2.playerName} dominates with a strike rate of ${sr2.toFixed(2)}, outpacing ${player1.playerName}'s ${sr1.toFixed(2)} by ${difference.toFixed(2)} points. That's about ${percentageDiff} percent superior!`;
    }
  },

  "average-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const avg1 = Number(player1.value);
    const avg2 = Number(player2.value);
    
    if (isNaN(avg1) || isNaN(avg2)) {
      return config.language === 'hindi'
        ? `औसत तुलना: ${player1.playerName}, ${player1.value}, ${player2.playerName}, ${player2.value}`
        : `Average comparison: ${player1.playerName}, ${player1.value}, ${player2.playerName}, ${player2.value}`;
    }

    const difference = Math.abs(avg1 - avg2);

    if (Math.abs(avg1 - avg2) < 1) {
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} का औसत लगभग समान है ${avg1.toFixed(2)} और ${avg2.toFixed(2)}। दोनों स्थिर प्रदर्शन करते हैं!`
        : `${player1.playerName} and ${player2.playerName} have remarkably similar averages at ${avg1.toFixed(2)} and ${avg2.toFixed(2)}. Both are consistent performers!`;
    }

    if (avg1 > avg2) {
      return config.language === 'hindi'
        ? `${player1.playerName} ${avg1.toFixed(2)} के औसत से आगे हैं, जो ${player2.playerName} के ${avg2.toFixed(2)} से ${difference.toFixed(2)} रन बेहतर है। ${player1.playerName} से उत्कृष्ट स्थिरता!`
        : `${player1.playerName} leads with an average of ${avg1.toFixed(2)}, which is ${difference.toFixed(2)} runs better than ${player2.playerName}'s ${avg2.toFixed(2)}. Excellent consistency from ${player1.playerName}!`;
    } else {
      return config.language === 'hindi'
        ? `${player2.playerName} ${avg2.toFixed(2)} के औसत से बेहतरीन हैं, ${player1.playerName} के ${avg1.toFixed(2)} से ${difference.toFixed(2)} रन आगे। ${player2.playerName} की स्थिरता का सबूत!`
        : `${player2.playerName} excels with an average of ${avg2.toFixed(2)}, ${difference.toFixed(2)} runs ahead of ${player1.playerName}'s ${avg1.toFixed(2)}. A testament to ${player2.playerName}'s consistency!`;
    }
  },

  "runs-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const runs1 = Number(player1.value);
    const runs2 = Number(player2.value);
    
    if (isNaN(runs1) || isNaN(runs2)) {
      return config.language === 'hindi'
        ? `रन तुलना: ${player1.playerName}, ${player1.value} रन, ${player2.playerName}, ${player2.value} रन`
        : `Runs comparison: ${player1.playerName}, ${player1.value} runs, ${player2.playerName}, ${player2.value} runs`;
    }

    const difference = Math.abs(runs1 - runs2);

    if (difference < 100) {
      return config.language === 'hindi'
        ? `${player1.playerName} ने ${runs1} रन बनाए और ${player2.playerName} ने ${runs2} रन। अंतर केवल ${difference} रन है, यह गला काट मुकाबला है!`
        : `${player1.playerName} has scored ${runs1} runs and ${player2.playerName} has ${runs2} runs. The difference is just ${difference} runs, making this a neck-and-neck race!`;
    }

    if (runs1 > runs2) {
      return config.language === 'hindi'
        ? `${player1.playerName} ने ${runs1} रन जमा किए, ${player2.playerName} से ${difference} रन आगे! ${player2.playerName} ने ${runs2} रन बनाए।`
        : `${player1.playerName} has scored ${runs1} runs, leading ${player2.playerName} by ${difference} runs! ${player2.playerName} has scored ${runs2} runs in comparison.`;
    } else {
      return config.language === 'hindi'
        ? `${player2.playerName} ${runs2} रन के साथ आगे हैं, ${player1.playerName} के ${runs1} रन से ${difference} रन का अंतर!`
        : `${player2.playerName} is ahead with ${runs2} runs, a margin of ${difference} runs over ${player1.playerName}'s ${runs1} runs!`;
    }
  },

  "centuries-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const c1 = Number(player1.value);
    const c2 = Number(player2.value);
    
    if (isNaN(c1) || isNaN(c2)) {
      return config.language === 'hindi'
        ? `शतक तुलना: ${player1.playerName}, ${player1.value} शतक, ${player2.playerName}, ${player2.value} शतक`
        : `Centuries comparison: ${player1.playerName}, ${player1.value} hundreds, ${player2.playerName}, ${player2.value} hundreds`;
    }

    if (c1 === c2) {
      if (c1 === 0) {
        return config.language === 'hindi'
          ? `न तो ${player1.playerName} और न ही ${player2.playerName} ने अभी तक शतक लगाया है। दोनों इस मील के पत्थर की तलाश में हैं!`
          : `Neither ${player1.playerName} nor ${player2.playerName} have scored a hundred yet. Both are still hunting for that milestone!`;
      }
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} दोनों ${c1} शतक के साथ बराबर हैं। समान प्रतिभा!`
        : `Both ${player1.playerName} and ${player2.playerName} are tied with ${c1} hundred${c1 !== 1 ? 's' : ''} each. Equal brilliance!`;
    }

    if (c1 > c2) {
      if (c2 === 0) {
        return config.language === 'hindi'
          ? `${player1.playerName} के ${c1} शतक हैं जबकि ${player2.playerName} अभी उस मुकाम तक नहीं पहुंचे हैं!`
          : `${player1.playerName} has ${c1} hundred${c1 !== 1 ? 's' : ''} while ${player2.playerName} is yet to reach that milestone!`;
      }
      return config.language === 'hindi'
        ? `${player1.playerName} ${c1} शतक के साथ आगे हैं, ${player2.playerName} के ${c2} से ${c1 - c2} अधिक!`
        : `${player1.playerName} leads with ${c1} hundred${c1 !== 1 ? 's' : ''}, ${c1 - c2} more than ${player2.playerName}'s ${c2}!`;
    } else {
      if (c1 === 0) {
        return config.language === 'hindi'
          ? `${player2.playerName} के ${c2} शतक हैं जबकि ${player1.playerName} अभी उस निशान तक नहीं पहुंचे हैं!`
          : `${player2.playerName} has ${c2} hundred${c2 !== 1 ? 's' : ''} while ${player1.playerName} hasn't reached that mark yet!`;
      }
      return config.language === 'hindi'
        ? `${player2.playerName} ${c2} शतक के साथ हावी हैं, ${player1.playerName} के ${c1} से ${c2 - c1} शतक आगे!`
        : `${player2.playerName} dominates with ${c2} hundred${c2 !== 1 ? 's' : ''}, ${c2 - c1} ahead of ${player1.playerName}'s ${c1}!`;
    }
  },

  "highest-score-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const rawScore1 = String(player1.value).trim();
    const rawScore2 = String(player2.value).trim();
    const notOut1 = rawScore1.includes('*');
    const notOut2 = rawScore2.includes('*');
    const score1 = rawScore1.replace('*', '').trim();
    const score2 = rawScore2.replace('*', '').trim();
    const s1 = Number(score1);
    const s2 = Number(score2);
    let notOutText1 = notOut1 ? (config.language === 'hindi' ? ' (नाबाद)' : ' (not out)') : '';
    let notOutText2 = notOut2 ? (config.language === 'hindi' ? ' (नाबाद)' : ' (not out)') : '';
    if (isNaN(s1) || isNaN(s2)) {
      return config.language === 'hindi'
        ? `सर्वाधिक रन की तुलना: ${player1.playerName}, ${score1}${notOutText1}, ${player2.playerName}, ${score2}${notOutText2}`
        : `Highest score comparison: ${player1.playerName}, ${score1}${notOutText1}, ${player2.playerName}, ${score2}${notOutText2}`;
    }
    const difference = Math.abs(s1 - s2);
    if (difference === 0) {
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} का सर्वाधिक स्कोर ${score1}${notOutText1} और ${score2}${notOutText2}, बराबर है, दोनों ने शानदार पारियां खेली हैं!`
        : `${player1.playerName} and ${player2.playerName} have identical highest scores with ${score1}${notOutText1} and ${score2}${notOutText2} respectively. Both are remarkable innings!`;
    }
    if (difference < 5) {
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} का सर्वाधिक स्कोर ${score1}${notOutText1} और ${score2}${notOutText2} लगभग समान है। दोनों शानदार पारियां!`
        : `${player1.playerName} and ${player2.playerName} have almost identical highest scores with ${score1}${notOutText1} and ${score2}${notOutText2} respectively. Both are remarkable innings!`;
    }
    if (s1 > s2) {
      return config.language === 'hindi'
        ? `${player1.playerName} का व्यक्तिगत सर्वश्रेष्ठ ${score1}${notOutText1} है, जो ${player2.playerName} के ${score2}${notOutText2} से ${difference} रन अधिक है। ${player1.playerName} की यादगार पारी!`
        : `${player1.playerName} has a higher personal best of ${score1}${notOutText1}, which is ${difference} runs more than ${player2.playerName}'s ${score2}${notOutText2}. A truly memorable knock from ${player1.playerName}!`;
    } else {
      return config.language === 'hindi'
        ? `${player2.playerName} का सर्वाधिक स्कोर ${score2}${notOutText2} है, ${player1.playerName} के ${score1}${notOutText1} से ${difference} रन आगे। ${player2.playerName} की उत्कृष्ट पारी!`
        : `${player2.playerName} holds the edge with a highest score of ${score2}${notOutText2}, ${difference} runs ahead of ${player1.playerName}'s ${score1}${notOutText1}. An outstanding innings from ${player2.playerName}!`;
    }
  },

  "matches-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const m1 = Number(player1.value);
    const m2 = Number(player2.value);
    
    if (isNaN(m1) || isNaN(m2)) {
      return config.language === 'hindi'
        ? `मैच तुलना: ${player1.playerName}, ${player1.value} मैच, ${player2.playerName}, ${player2.value} मैच`
        : `Matches comparison: ${player1.playerName}, ${player1.value} matches, ${player2.playerName}, ${player2.value} matches`;
    }

    const difference = Math.abs(m1 - m2);

    if (m1 === m2) {
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} दोनों ने ${m1} मैच खेले हैं। एक जैसा अनुभव, अलग कहानियां!`
        : `Both ${player1.playerName} and ${player2.playerName} have played exactly ${m1} matches. Same journey, different stories!`;
    }

    if (difference <= 5) {
      return config.language === 'hindi'
        ? `${player1.playerName} ने ${m1} मैच खेले हैं जबकि ${player2.playerName} ने ${m2} मैच। मैदान पर लगभग समान अनुभव!`
        : `${player1.playerName} has played ${m1} matches while ${player2.playerName} has ${m2}. Almost equal experience on the field!`;
    }

    if (m1 > m2) {
      return config.language === 'hindi'
        ? `${player1.playerName} ${m1} मैच के साथ अधिक अनुभवी हैं, ${player2.playerName} के ${m2} मैच से ${difference} अधिक!`
        : `${player1.playerName} is the more experienced warrior with ${m1} matches under the belt, ${difference} more than ${player2.playerName}'s ${m2} matches!`;
    } else {
      return config.language === 'hindi'
        ? `${player2.playerName} ${m2} मैच के साथ अधिक अनुभवी हैं, ${player1.playerName} के ${m1} से ${difference} मैच आगे!`
        : `${player2.playerName} brings more experience with ${m2} matches played, ${difference} ahead of ${player1.playerName}'s ${m1}!`;
    }
  },

  "fifties-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const f1 = Number(player1.value);
    const f2 = Number(player2.value);
    
    if (isNaN(f1) || isNaN(f2)) {
      return config.language === 'hindi'
        ? `अर्धशतक तुलना: ${player1.playerName}, ${player1.value} अर्धशतक, ${player2.playerName}, ${player2.value} अर्धशतक`
        : `Fifties comparison: ${player1.playerName}, ${player1.value} fifties, ${player2.playerName}, ${player2.value} fifties`;
    }

    if (f1 === f2) {
      if (f1 === 0) {
        return config.language === 'hindi'
          ? `${player1.playerName} और ${player2.playerName} दोनों को अभी पचास रन पूरा करना है। प्रतीक्षा जारी है!`
          : `Both ${player1.playerName} and ${player2.playerName} are yet to register a fifty. The wait continues!`;
      }
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} ${f1} अर्धशतक के साथ बराबर हैं!`
        : `${player1.playerName} and ${player2.playerName} are neck and neck with ${f1} half-centur${f1 !== 1 ? 'ies' : 'y'} each!`;
    }

    if (f1 > f2) {
      if (f2 === 0) {
        return config.language === 'hindi'
          ? `${player1.playerName} के ${f1} अर्धशतक हैं जबकि ${player2.playerName} अभी पहले अर्धशतक का पीछा कर रहे हैं!`
          : `${player1.playerName} has ${f1} half-centur${f1 !== 1 ? 'ies' : 'y'} while ${player2.playerName} is still chasing that first fifty!`;
      }
      const diff = f1 - f2;
      return config.language === 'hindi'
        ? `${player1.playerName} ${f1} अर्धशतक के साथ चमकते हैं, ${player2.playerName} के ${f2} से ${diff} अधिक। ${player1.playerName} से लगातार योगदान!`
        : `${player1.playerName} shines with ${f1} half-centur${f1 !== 1 ? 'ies' : 'y'}, ${diff} more than ${player2.playerName}'s ${f2}. Consistent contributions from ${player1.playerName}!`;
    } else {
      if (f1 === 0) {
        return config.language === 'hindi'
          ? `${player2.playerName} ने ${f2} अर्धशतक बनाए हैं जबकि ${player1.playerName} पहले मील के पत्थर का इंतजार कर रहे हैं!`
          : `${player2.playerName} has notched up ${f2} half-centur${f2 !== 1 ? 'ies' : 'y'} while ${player1.playerName} awaits that first milestone!`;
      }
      const diff = f2 - f1;
      return config.language === 'hindi'
        ? `${player2.playerName} ${f2} अर्धशतक के साथ आगे हैं, ${player1.playerName} के ${f1} से ${diff} अधिक!`
        : `${player2.playerName} takes the lead with ${f2} half-centur${f2 !== 1 ? 'ies' : 'y'}, ${diff} more than ${player1.playerName}'s ${f1}!`;
    }
  },

  "not-outs-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const no1 = Number(player1.value);
    const no2 = Number(player2.value);
    
    if (isNaN(no1) || isNaN(no2)) {
      return config.language === 'hindi'
        ? `नाबाद तुलना: ${player1.playerName}, ${player1.value}, ${player2.playerName}, ${player2.value}`
        : `Not outs comparison: ${player1.playerName}, ${player1.value}, ${player2.playerName}, ${player2.value}`;
    }

    if (no1 === no2) {
      if (no1 === 0) {
        return config.language === 'hindi'
          ? `न तो ${player1.playerName} और न ही ${player2.playerName} नाबाद रहे हैं। दोनों आक्रामक क्रिकेट खेल रहे हैं!`
          : `Neither ${player1.playerName} nor ${player2.playerName} have remained not out. They're both playing aggressive cricket!`;
      }
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} दोनों ${no1} बार नाबाद रहे। समान रूप से भरोसेमंद फिनिशर!`
        : `Both ${player1.playerName} and ${player2.playerName} have ${no1} not out${no1 !== 1 ? 's' : ''}. Equally reliable finishers!`;
    }

    if (no1 > no2) {
      const diff = no1 - no2;
      return config.language === 'hindi'
        ? `${player1.playerName} ${no1} बार नाबाद रहे ${player2.playerName} के ${no2} की तुलना में। यह ${diff} अधिक अजेय पारियां हैं! ${player1.playerName} जानते हैं कैसे पूरा करना है!`
        : `${player1.playerName} has stayed not out ${no1} times compared to ${player2.playerName}'s ${no2}. That's ${diff} more unbeaten innings! ${player1.playerName} knows how to see it through!`;
    } else {
      const diff = no2 - no1;
      return config.language === 'hindi'
        ? `${player2.playerName} ${no2} बार नाबाद रहे, ${player1.playerName} के ${no1} से ${diff} अधिक। ${player2.playerName} में एक सच्चा फिनिशर!`
        : `${player2.playerName} has remained not out ${no2} times, ${diff} more than ${player1.playerName}'s ${no1}. A true finisher in ${player2.playerName}!`;
    }
  },

  "ducks-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const d1 = Number(player1.value);
    const d2 = Number(player2.value);
    
    if (isNaN(d1) || isNaN(d2)) {
      return config.language === 'hindi'
        ? `शून्य तुलना: ${player1.playerName}, ${player1.value}, ${player2.playerName}, ${player2.value}`
        : `Ducks comparison: ${player1.playerName}, ${player1.value}, ${player2.playerName}, ${player2.value}`;
    }

    if (d1 === 0 && d2 === 0) {
      return config.language === 'hindi'
        ? `शानदार खबर! न तो ${player1.playerName} और न ही ${player2.playerName} शून्य पर आउट हुए हैं। दोनों ने डरावने शून्य से बचा!`
        : `Excellent news! Neither ${player1.playerName} nor ${player2.playerName} have been dismissed for a duck. Both have avoided the dreaded zero!`;
    }

    if (d1 === d2) {
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} दोनों ${d1} बार शून्य पर आउट हुए। हर बल्लेबाज को यह चुनौती मिलती है!`
        : `Both ${player1.playerName} and ${player2.playerName} have ${d1} duck${d1 !== 1 ? 's' : ''}. Every batsman faces this challenge!`;
    }

    if (d1 < d2) {
      if (d1 === 0) {
        return config.language === 'hindi'
          ? `${player1.playerName} ने शून्य से पूरी तरह बचा जबकि ${player2.playerName} के ${d2} हैं। ${player1.playerName} के लिए साफ स्लेट!`
          : `${player1.playerName} has avoided ducks completely while ${player2.playerName} has ${d2}. Clean slate for ${player1.playerName}!`;
      }
      const diff = d2 - d1;
      return config.language === 'hindi'
        ? `${player1.playerName} के ${d1} शून्य हैं, ${player2.playerName} के ${d2} से ${diff} कम।`
        : `${player1.playerName} has ${d1} duck${d1 !== 1 ? 's' : ''}, ${diff} fewer than ${player2.playerName}'s ${d2}. Better start consistency from ${player1.playerName}!`;
    } else {
      if (d2 === 0) {
        return config.language === 'hindi'
          ? `${player2.playerName} कभी शून्य पर आउट नहीं हुए जबकि ${player1.playerName} के ${d1} हैं। ${player2.playerName} का पर्फेक्ट रिकॉर्ड!`
          : `${player2.playerName} has never been dismissed for a duck while ${player1.playerName} has ${d1}. Perfect record for ${player2.playerName}!`;
      }
      const diff = d1 - d2;
      return config.language === 'hindi'
        ? `${player2.playerName} के ${d2} शून्य हैं, ${player1.playerName} के ${d1} से ${diff} कम। ${player2.playerName} बेहतर शुरुआत दिखाते हैं!`
        : `${player2.playerName} has ${d2} duck${d2 !== 1 ? 's' : ''}, ${diff} fewer than ${player1.playerName}'s ${d1}. ${player2.playerName} shows better opening form!`;
    }
  },

  "fours-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const f1 = Number(player1.value);
    const f2 = Number(player2.value);
    
    if (isNaN(f1) || isNaN(f2)) {
      return config.language === 'hindi'
        ? `चौकों की तुलना: ${player1.playerName}, ${player1.value} चौके, ${player2.playerName}, ${player2.value} चौके`
        : `Fours comparison: ${player1.playerName}, ${player1.value} fours, ${player2.playerName}, ${player2.value} fours`;
    }

    const difference = Math.abs(f1 - f2);

    if (difference < 10) {
      return config.language === 'hindi'
        ? `${player1.playerName} ने ${f1} चौके लगाए जबकि ${player2.playerName} ने ${f2}। लगभग समान चौके! दोनों गैप खोजने में माहिर!`
        : `${player1.playerName} has ${f1} boundaries while ${player2.playerName} has ${f2}. Almost identical boundary counts! Both love finding the gaps!`;
    }

    if (f1 > f2) {
      return config.language === 'hindi'
        ? `${player1.playerName} ने ${f1} चौके ठोके, यह ${player2.playerName} के ${f2} से ${difference} अधिक है! ${player1.playerName} फील्ड को भेदने में माहिर हैं!`
        : `${player1.playerName} has smashed ${f1} boundaries, that's ${difference} more than ${player2.playerName}'s ${f2}! ${player1.playerName} is a master at piercing the field!`;
    } else {
      return config.language === 'hindi'
        ? `${player2.playerName} ${f2} चौकों के साथ आगे हैं, ${player1.playerName} के ${f1} से ${difference} चौके आगे! ${player2.playerName} जानते हैं बाउंड्री कैसे खोजना है!`
        : `${player2.playerName} leads the boundary count with ${f2} fours, ${difference} ahead of ${player1.playerName}'s ${f1}! ${player2.playerName} knows how to find the fence!`;
    }
  },

  "sixes-comparison-speech": (player1: PlayerStat, player2: PlayerStat): string => {
    const s1 = Number(player1.value);
    const s2 = Number(player2.value);
    
    if (isNaN(s1) || isNaN(s2)) {
      return config.language === 'hindi'
        ? `छक्कों की तुलना: ${player1.playerName}, ${player1.value} छक्के, ${player2.playerName}, ${player2.value} छक्के`
        : `Sixes comparison: ${player1.playerName}, ${player1.value} sixes, ${player2.playerName}, ${player2.value} sixes`;
    }

    if (s1 === 0 && s2 === 0) {
      return config.language === 'hindi'
        ? `दिलचस्प! न तो ${player1.playerName} और न ही ${player2.playerName} ने छक्का लगाया है। वे जमीन पर सुरक्षित खेल रहे हैं!`
        : `Interesting! Neither ${player1.playerName} nor ${player2.playerName} have hit a six. They're playing it safe along the ground!`;
    }

    if (s1 === s2) {
      return config.language === 'hindi'
        ? `${player1.playerName} और ${player2.playerName} दोनों ने ${s1} छक्के लगाए हैं! समान पावर हिटर!`
        : `Both ${player1.playerName} and ${player2.playerName} have launched ${s1} maximum${s1 !== 1 ? 's' : ''}! Equal power hitters!`;
    }

    const difference = Math.abs(s1 - s2);

    if (s1 > s2) {
      if (s2 === 0) {
        return config.language === 'hindi'
          ? `${player1.playerName} ने ${s1} गेंदें भीड़ में भेजीं जबकि ${player2.playerName} अभी बाउंड्री पार नहीं कर पाए! ${player1.playerName} पावर गेम लाते हैं!`
          : `${player1.playerName} has sent ${s1} balls into the crowd while ${player2.playerName} is yet to clear the boundary! ${player1.playerName} brings the power game!`;
      }
      return config.language === 'hindi'
        ? `${player1.playerName} ने ${s1} बार छक्के लगाए, ${player2.playerName} के ${s2} से ${difference} अधिक! ${player1.playerName} कितना बड़ा हिटर है!`
        : `${player1.playerName} has cleared the boundary ${s1} times, ${difference} more than ${player2.playerName}'s ${s2}! What a big hitter ${player1.playerName} is!`;
    } else {
      if (s1 === 0) {
        return config.language === 'hindi'
          ? `${player2.playerName} ने ${s2} छक्के लगाए जबकि ${player1.playerName} अभी रस्सियां पार नहीं कर पाए! ${player2.playerName} विस्फोटक शक्ति लाते हैं!`
          : `${player2.playerName} has launched ${s2} maximums while ${player1.playerName} hasn't cleared the ropes yet! ${player2.playerName} brings explosive power!`;
      }
      return config.language === 'hindi'
        ? `${player2.playerName} ${s2} छक्कों के साथ हावी हैं, ${player1.playerName} के ${s1} से ${difference} आगे! ${player2.playerName} बड़े शॉट पसंद करते हैं!`
        : `${player2.playerName} dominates the six-hitting with ${s2} maximums, ${difference} ahead of ${player1.playerName}'s ${s1}! ${player2.playerName} loves going big!`;
    }
  }
};
