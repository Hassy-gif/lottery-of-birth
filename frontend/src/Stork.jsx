import { useEffect, useState } from "react";

// Stella the stork: an original cartoon guide, drawn in SVG and animated with CSS.
function StorkDrawing({ carrying }) {
  return (
    <svg viewBox="0 0 140 140" className="stork-svg" aria-hidden="true">
      {/* legs */}
      <path d="M62 98 L58 126 M74 98 L78 126" stroke="#ff8a3d" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M52 127 h12 M72 127 h12" stroke="#ff8a3d" strokeWidth="3.5" strokeLinecap="round" />
      {/* back wing */}
      <g className="wing wing-back">
        <path d="M70 70 C 40 40, 18 52, 14 66 C 34 66, 50 76, 70 82 Z" fill="#e6ecf5" />
      </g>
      {/* body */}
      <ellipse cx="68" cy="82" rx="26" ry="20" fill="#ffffff" stroke="#d5dce8" strokeWidth="2" />
      <path d="M44 86 C 36 92, 30 92, 26 90 C 32 84, 38 82, 46 80 Z" fill="#2b2d42" />
      {/* neck */}
      <path d="M82 70 C 92 58, 90 44, 92 34" stroke="#ffffff" strokeWidth="12" fill="none" strokeLinecap="round" />
      {/* head */}
      <circle cx="94" cy="30" r="13" fill="#ffffff" stroke="#d5dce8" strokeWidth="2" />
      {/* mail cap */}
      <path d="M82 24 C 84 12, 104 10, 107 22 Z" fill="#5b8cff" />
      <rect x="100" y="20" width="12" height="4" rx="2" fill="#3a63c9" />
      {/* eye */}
      <circle cx="98" cy="29" r="4" fill="#2b2d42" />
      <circle cx="99.5" cy="27.5" r="1.4" fill="#fff" />
      {/* cheek */}
      <circle cx="93" cy="36" r="3" fill="#ffb3c7" opacity="0.8" />
      {/* beak */}
      <path d="M105 32 L134 38 L105 39 Z" fill="#ff8a3d" />
      {/* front wing */}
      <g className="wing wing-front">
        <path d="M66 74 C 48 52, 28 58, 24 70 C 40 70, 52 80, 70 86 Z" fill="#ffffff" stroke="#d5dce8" strokeWidth="2" />
        <path d="M24 70 C 30 72, 34 74, 38 76" stroke="#2b2d42" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      {/* baby bundle hanging from the beak */}
      {carrying && (
        <g className="bundle">
          <path d="M126 38 L126 52" stroke="#c9a27a" strokeWidth="2" />
          <path d="M112 52 Q126 44 140 52 L136 70 Q126 76 116 70 Z" fill="#ffd6e7" stroke="#f3a9c6" strokeWidth="1.5" />
          <circle cx="126" cy="58" r="6" fill="#ffd9b0" />
          <circle cx="124" cy="57" r="0.9" fill="#2b2d42" />
          <circle cx="128" cy="57" r="0.9" fill="#2b2d42" />
        </g>
      )}
    </svg>
  );
}

// Types the line out letter by letter, like a game character talking. Tap to finish.
export default function Stork({ line, mood = "idle", carrying = false }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    setShown(0);
    if (!line) return;
    const chars = [...line];
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setShown(i);
      if (i >= chars.length) clearInterval(id);
    }, 22);
    return () => clearInterval(id);
  }, [line]);

  const chars = [...(line || "")];
  const text = chars.slice(0, shown).join("");
  const rest = chars.slice(shown).join(""); // invisible, keeps the bubble from jumping in size

  return (
    <div className={`stork stork-${mood}`}>
      <StorkDrawing carrying={carrying} />
      {line && (
        <button className="bubble" onClick={() => setShown(Infinity)} aria-live="polite">
          <span className="bubble-name">Stella</span>
          {text}
          <span className="bubble-rest">{rest}</span>
        </button>
      )}
    </div>
  );
}
