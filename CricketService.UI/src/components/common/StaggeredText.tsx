import React, { useMemo } from "react";
import { motion } from "framer-motion";

interface StaggeredTextProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
}

// Function to split text into grapheme clusters (handles Hindi/Devanagari properly)
const getGraphemes = (text: string): string[] => {
  // Use Intl.Segmenter if available (modern browsers)
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new (Intl as any).Segmenter('en', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s: any) => s.segment);
  }
  
  // Fallback: Use regex to handle combining characters for Hindi/Devanagari
  // This regex matches base character + combining marks (vowel signs, matras, etc.)
  const graphemeRegex = /[\u0900-\u097F][\u0900-\u097F\u200C\u200D]*/g;
  const matches = text.match(graphemeRegex);
  
  if (matches) {
    // For Hindi text, split by grapheme clusters
    const graphemes: string[] = [];
    let lastIndex = 0;
    
    text.replace(graphemeRegex, (match, index) => {
      // Add non-Hindi characters before this match
      if (index > lastIndex) {
        graphemes.push(...text.substring(lastIndex, index).split(''));
      }
      // Add the Hindi grapheme cluster
      graphemes.push(match);
      lastIndex = index + match.length;
      return match;
    });
    
    // Add remaining non-Hindi characters
    if (lastIndex < text.length) {
      graphemes.push(...text.substring(lastIndex).split(''));
    }
    
    return graphemes;
  }
  
  // For pure English text, simple split
  return text.split('');
};

const StaggeredText: React.FC<StaggeredTextProps> = ({ text, className, style }) => {
  // Memoize the grapheme splitting to avoid recalculation
  const graphemes = useMemo(() => getGraphemes(text), [text]);
  
  return (
    <motion.div
      className={className}
      style={style}
      initial="hidden"
      animate="visible"
      variants={{
        visible: { transition: { staggerChildren: 0.045 } },
        hidden: {},
      }}
    >
      {graphemes.map((char, i) => (
        <motion.span
          key={i}
          style={{ display: "inline-block" }}
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 400, damping: 24 } },
          }}
        >
          {char === " " ? "\u00A0" : char}
        </motion.span>
      ))}
    </motion.div>
  );
};

export default StaggeredText;
