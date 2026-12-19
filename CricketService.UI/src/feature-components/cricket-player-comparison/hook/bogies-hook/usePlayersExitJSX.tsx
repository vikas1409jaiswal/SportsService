import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { speakText, SpeechLanguage } from "../../../../components/common/SpeakText";
import "./PlayersExitJSX.scss";
import { config } from '../../../../configs';

interface UsePlayersExitJSXProps {
  currentIndex: number;
  totalSlides: number;
  showYouTubeInteraction: boolean;
  setShowYouTubeInteraction: (show: boolean) => void;
}

const usePlayersExitJSX = ({
  currentIndex,
  totalSlides,
  showYouTubeInteraction,
  setShowYouTubeInteraction,
}: UsePlayersExitJSXProps): JSX.Element => {
  const lastPlayedIndexRef = React.useRef<number>(-1);
  const exitSlideIndex = totalSlides - 1;

  useEffect(() => {
    // Only play speech when we reach the exit slide
    if (currentIndex !== exitSlideIndex || lastPlayedIndexRef.current === currentIndex) return;
    
    const timer = setTimeout(() => {
      let speechText = '';
      let lang = SpeechLanguage.EnglishIndian;
      
      if (config.language === 'hindi') {
        speechText = `यह रहा हमारा विस्तृत तुलना! अगर आपको यह विश्लेषण और आंकड़ों की व्याख्या पसंद आई, तो कृपया लाइक बटन दबाकर, इस वीडियो को क्रिकेट प्रेमियों के साथ शेयर करके, और अधिक गहन क्रिकेट विश्लेषण और खिलाड़ी तुलना के लिए हमारे चैनल को सब्सक्राइब करके हमारा समर्थन करें। आपका समर्थन हमें और बेहतर Videos बनाने में मदद करता है!`;
        lang = SpeechLanguage.EnglishIndian;
      } else {
        speechText = `That concludes our detailed comparison! If you found this analysis helpful and enjoyed the statistics breakdown, please consider supporting us by hitting the like button, sharing this video with fellow cricket fans, and subscribing to our channel for more in-depth cricket analytics and player comparisons. Your support helps us create more quality content!`;
        lang = SpeechLanguage.EnglishIndian;
      }
      
      window.speechSynthesis.cancel();
      speakText(speechText, lang);
      
      // Show YouTube interaction after speech starts
      setTimeout(() => {
        setShowYouTubeInteraction(true);
      }, 2000);
      
      lastPlayedIndexRef.current = currentIndex;
    }, 500);

    return () => {
      clearTimeout(timer);
    };
  }, [currentIndex, exitSlideIndex, setShowYouTubeInteraction]);
  
  // Reset when user navigates away from exit slide
  useEffect(() => {
    if (currentIndex !== exitSlideIndex) {
      lastPlayedIndexRef.current = -1;
      setShowYouTubeInteraction(false);
    }
  }, [currentIndex, exitSlideIndex, setShowYouTubeInteraction]);

  // Cancel speech on every index change
  useEffect(() => {
    if (currentIndex !== exitSlideIndex) {
      window.speechSynthesis.cancel();
    }
  }, [currentIndex, exitSlideIndex]);

  return (
    <motion.div 
      className="players-exit-container"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
    >
      {/* Background gradient animation */}
      <motion.div 
        className="exit-background"
        animate={{
          background: [
            "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
            "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
            "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          ]
        }}
        transition={{ duration: 10, repeat: Infinity }}
      />

      {/* Floating cricket elements */}
      <div className="floating-cricket-elements">
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="cricket-ball-icon"
            initial={{ 
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
              scale: 0,
              opacity: 0
            }}
            animate={{ 
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
              scale: [0, 1.5, 0],
              opacity: [0, 0.6, 0],
              rotate: 360
            }}
            transition={{
              duration: 4 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 2
            }}
          >
            🏏
          </motion.div>
        ))}
      </div>

      {/* Main content */}
      <div className="exit-content">
        <motion.div 
          className="exit-header"
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <motion.h1
            className="exit-title"
            animate={{
              scale: [1, 1.05, 1],
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            {config.language === 'hindi' ? 'देखने के लिए धन्यवाद!' : 'Thanks for Watching!'}
          </motion.h1>
          
          <motion.p 
            className="exit-subtitle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
          >
            {config.language === 'hindi' 
              ? '🏆 आशा है आपको आंकड़ों का विश्लेषण पसंद आया 🏆'
              : '🏆 Hope you enjoyed the statistical breakdown 🏆'
            }
          </motion.p>
        </motion.div>

        <motion.div 
          className="exit-message"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.8 }}
        >
          <p className="support-message">
            {config.language === 'hindi'
              ? 'अगर आपको यह तुलना उपयोगी लगी, तो कृपया हमारा समर्थन करें!'
              : 'If you found this comparison insightful, please support us!'
            }
          </p>
          <motion.div 
            className="support-actions"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.8, duration: 0.6 }}
          >
            <span className="action-emoji">👍</span>
            <span className="action-text">{config.language === 'hindi' ? 'लाइक' : 'Like'}</span>
            <span className="separator">•</span>
            <span className="action-emoji">📤</span>
            <span className="action-text">{config.language === 'hindi' ? 'शेयर' : 'Share'}</span>
            <span className="separator">•</span>
            <span className="action-emoji">🔔</span>
            <span className="action-text">{config.language === 'hindi' ? 'सब्सक्राइब' : 'Subscribe'}</span>
          </motion.div>
        </motion.div>

        <motion.div 
          className="cricket-quote"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.2, duration: 0.8 }}
        >
          <p>
            {config.language === 'hindi'
              ? '"क्रिकेट एक टीम का खेल है। अगर आप अपने लिए प्रसिद्धि चाहते हैं, तो एक व्यक्तिगत खेल खेलें।" - गौतम गंभीर'
              : '"Cricket is a team game. If you want fame for yourself, go play an individual game." - Gautam Gambhir'
            }
          </p>
        </motion.div>
      </div>

     
      {/* <YouTubeInteraction 
        show={showYouTubeInteraction} 
        duration={8000}
        onComplete={() => setShowYouTubeInteraction(false)}
      /> */}
    </motion.div>
  );
};

export default usePlayersExitJSX;
