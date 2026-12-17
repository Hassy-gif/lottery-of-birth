// Cartoon scenes for each chapter of a life, drawn in SVG and animated with CSS (Scenes.css).
// Everything here is original artwork made of simple shapes.
import { useEffect, useState } from "react";
import "./Scenes.css";
import Person from "./Character.jsx";

const W = 360;
const H = 220;

/* ---------- Building blocks ---------- */

function Sky({ mood = "day" }) {
  const skies = {
    day: ["#7fd3ff", "#c9f0ff"],
    dusk: ["#6a5acd", "#ffb38a"],
    sunset: ["#ff7e5f", "#feb47b"],
    night: ["#0f1640", "#2c3a78"],
    gray: ["#8a98ad", "#c7d0dc"],
    office: ["#f3e9dc", "#efe1cf"],
  };
  const [top, bottom] = skies[mood] || skies.day;
  return (
    <>
      <defs>
        <linearGradient id={`sky-${mood}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#sky-${mood})`} />
    </>
  );
}

function Ground({ color = "#7bd65a", dark = "#5cb544" }) {
  return (
    <>
      <path d={`M0 178 Q90 160 180 176 T360 170 V${H} H0Z`} fill={dark} />
      <path d={`M0 186 Q120 172 240 186 T360 182 V${H} H0Z`} fill={color} />
    </>
  );
}

const Sun = ({ x = 300, y = 40, cls = "" }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className={`sun ${cls}`}>
      {[...Array(8)].map((_, i) => (
        <rect key={i} x="-2" y="-30" width="4" height="10" rx="2" fill="#ffd23f" transform={`rotate(${i * 45})`} />
      ))}
      <circle r="16" fill="#ffd23f" />
    </g>
  </g>
);

const Moon = ({ x = 300, y = 40 }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="16" fill="#fff6c8" />
    <circle cx="7" cy="-5" r="14" fill="#1b2459" />
  </g>
);

const Stars = () => (
  <>
    {[[30, 30], [80, 60], [140, 25], [200, 50], [250, 20], [330, 80], [110, 90], [290, 110]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="1.8" fill="#fff" className="twinkle" style={{ animationDelay: `${i * 0.3}s` }} />
    ))}
  </>
);

const Cloud = ({ y = 40, delay = 0, s = 1 }) => (
  <g className="cloud" style={{ animationDelay: `${delay}s` }}>
    <g transform={`translate(0 ${y}) scale(${s})`}>
      <ellipse cx="30" cy="10" rx="28" ry="12" fill="#fff" opacity="0.9" />
      <ellipse cx="50" cy="4" rx="18" ry="12" fill="#fff" opacity="0.9" />
    </g>
  </g>
);

function House({ x, y, s = 1, lit = true, wall = "#ffb37a", roof = "#e4572e", glowIn = false }) {
  const win = lit ? "#ffe066" : "#3d4a6b";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="58" y="-92" width="12" height="22" fill="#8d5a3b" />
      <g className="smoke">
        <circle cx="64" cy="-100" r="5" fill="#fff" opacity="0.7" />
        <circle cx="68" cy="-110" r="6" fill="#fff" opacity="0.5" />
      </g>
      <rect x="0" y="-60" width="84" height="60" rx="4" fill={wall} />
      <polygon points="-8,-58 42,-98 92,-58" fill={roof} />
      <rect x="34" y="-32" width="16" height="32" rx="3" fill="#8d5a3b" />
      <circle cx="46" cy="-15" r="1.6" fill="#ffd23f" />
      {[10, 60].map((wx) => (
        <g key={wx}>
          <rect x={wx} y="-48" width="16" height="16" rx="2" fill={glowIn ? "#3d4a6b" : win} className={glowIn ? "lights-on" : lit ? "glow" : ""} />
          <path d={`M${wx + 8} -48 V-32 M${wx} -40 H${wx + 16}`} stroke="#fff" strokeWidth="1.5" />
        </g>
      ))}
    </g>
  );
}

function Mansion({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="-100" width="150" height="100" rx="4" fill="#fff4e0" />
      <polygon points="-10,-98 75,-140 160,-98" fill="#6c5ce7" />
      {[14, 44, 96, 126].map((cx) => (
        <rect key={cx} x={cx} y="-100" width="8" height="100" fill="#f1e2c4" />
      ))}
      {[[24, -84], [104, -84], [24, -48], [104, -48]].map(([wx, wy], i) => (
        <rect key={i} x={wx} y={wy} width="22" height="20" rx="2" fill="#ffe066" className="glow" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
      <rect x="62" y="-46" width="26" height="46" rx="4" fill="#8d5a3b" />
      <polygon points="75,-128 79,-120 88,-119 81,-113 83,-104 75,-109 67,-104 69,-113 62,-119 71,-120" fill="#ffd23f" className="sparkle" />
    </g>
  );
}

const Baby = ({ x, y, look, cls = "" }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className={cls}>
      <ellipse cx="0" cy="0" rx="13" ry="9" fill="#ffd6e7" stroke="#f3a9c6" strokeWidth="1.5" />
      <circle cx="-6" cy="-4" r="7" fill={look.skin} />
      <circle cx="-8" cy="-5" r="0.9" fill="#2b2d42" />
      <circle cx="-4" cy="-5" r="0.9" fill="#2b2d42" />
    </g>
  </g>
);

const MiniStork = ({ withBundle = true }) => (
  <g>
    <ellipse cx="0" cy="0" rx="20" ry="11" fill="#fff" stroke="#d5dce8" strokeWidth="1.5" />
    <path d="M14 -4 Q24 -14 26 -22" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
    <circle cx="27" cy="-24" r="7" fill="#fff" stroke="#d5dce8" />
    <path d="M23 -29 Q27 -36 32 -29Z" fill="#5b8cff" />
    <circle cx="29" cy="-25" r="1.6" fill="#2b2d42" />
    <path d="M33 -23 L50 -20 L33 -19Z" fill="#ff8a3d" />
    <g className="mini-wing"><path d="M-4 -4 Q-20 -30 -34 -18 Q-18 -10 -2 2Z" fill="#eef2f8" stroke="#d5dce8" /></g>
    {withBundle && (
      <g>
        <path d="M46 -20 V-8" stroke="#c9a27a" strokeWidth="1.5" />
        <ellipse cx="46" cy="0" rx="9" ry="7" fill="#ffd6e7" stroke="#f3a9c6" />
      </g>
    )}
  </g>
);

const Heart = ({ x, y, s = 1, delay = 0, cls = "float", color = "#ff6b9a" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className={cls} style={{ animationDelay: `${delay}s` }}
      d="M0 6 C-10 -2 -10 -12 -3 -12 C0 -12 0 -9 0 -8 C0 -9 0 -12 3 -12 C10 -12 10 -2 0 6Z" fill={color} />
  </g>
);

const Emoji = ({ x, y, e, delay = 0, size = 20, cls = "float" }) => (
  <text x={x} y={y} fontSize={size} textAnchor="middle" className={cls} style={{ animationDelay: `${delay}s` }}>{e}</text>
);

const Confetti = ({ n = 24 }) => (
  <>
    {[...Array(n)].map((_, i) => (
      <rect key={i} x={(i * 47) % W} y="-10" width="5" height="8" rx="1"
        fill={["#ffd23f", "#ff6b9a", "#5be0ff", "#8be36b", "#b46bff"][i % 5]}
        className="fall" style={{ animationDelay: `${(i % 8) * 0.25}s`, animationDuration: `${2 + (i % 4) * 0.4}s` }} />
    ))}
  </>
);

function RockingChair({ x, y, look }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="rock">
        <path d="M-30 0 Q0 10 30 0" stroke="#8d5a3b" strokeWidth="4" fill="none" />
        <rect x="-24" y="-66" width="7" height="64" rx="3" fill="#a86b45" />
        <rect x="-24" y="-26" width="44" height="7" rx="3" fill="#a86b45" />
        <rect x="14" y="-26" width="5" height="24" fill="#a86b45" />
        <Person x={-2} y={-4} s={0.95} look={look} pose="sit" />
      </g>
    </g>
  );
}

const Tree = ({ x, y, s = 1, fruit }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-5" y="-40" width="10" height="40" rx="3" fill="#8d5a3b" />
    <g className="sway">
      <circle cx="0" cy="-52" r="22" fill="#4caf50" />
      <circle cx="-16" cy="-40" r="14" fill="#43a047" />
      <circle cx="16" cy="-42" r="15" fill="#66bb6a" />
      {fruit && [[-8, -50], [10, -58], [4, -40]].map(([fx, fy], i) => <circle key={i} cx={fx} cy={fy} r="3.5" fill={fruit} />)}
    </g>
  </g>
);

const Flowers = ({ y = 196 }) => (
  <>
    {[[20, "#ff6b9a"], [70, "#ffd23f"], [135, "#fff"], [205, "#b46bff"], [262, "#ff9f43"], [330, "#ff6b9a"]].map(([x, c]) => (
      <g key={x} transform={`translate(${x} ${y + (x % 7)})`}>
        <path d="M0 0 V-8" stroke="#3f8f34" strokeWidth="1.5" />
        <circle cx="0" cy="-9" r="3" fill={c} /><circle cx="0" cy="-9" r="1.2" fill="#ffd23f" />
      </g>
    ))}
  </>
);

/* ---------- Scenes, one per kind of chapter ---------- */

function scene(event, ctx, arrived) {
  const { you, partner, kidLooks } = ctx;
  const good = event.good;
  const d = event.data || {};
  const age = event.age ?? 25;
  const me = { ...you, age };
  const mate = { ...partner, age };
  const grownUp = (look, a = 34) => ({ ...look, age: a });
  const kid = (i, a = 6) => ({ ...kidLooks[i % kidLooks.length], age: a });
  const walkOrStand = arrived ? "stand" : "walk";

  switch (event.type) {
    case "born":
      return (
        <>
          <Sky mood="day" /><Sun /><Cloud y={30} /><Cloud y={70} delay={-6} s={0.7} /><Ground /><Flowers />
          <House x={20} y={182} />
          <Tree x={330} y={186} s={0.8} />
          <Person x={200} y={192} look={grownUp(kidLooks[6])} pose={arrived ? "cheer" : "stand"} />
          <Person x={290} y={192} look={grownUp(kidLooks[7])} pose={arrived ? "cheer" : "wave"} flip />
          <g transform="translate(245 188)">
            <rect x="-22" y="-20" width="44" height="16" rx="4" fill="#ffe3c2" stroke="#d9a46a" />
            <path d="M-20 -4 V6 M20 -4 V6" stroke="#d9a46a" strokeWidth="3" />
          </g>
          <Baby x={245} y={172} look={you} cls="drop-in" />
          <g className="stork-across"><g transform="translate(0 70)"><MiniStork /></g></g>
          <Heart x={233} y={150} delay={2.4} /><Heart x={257} y={146} delay={2.8} s={0.8} /><Heart x={245} y={140} delay={3.2} s={1.2} />
        </>
      );
    case "electricity":
      return good ? (
        <>
          <Sky mood="dusk" /><Stars /><Ground color="#6fbf54" dark="#4f9a3e" /><Flowers />
          <House x={110} y={182} glowIn />
          <Tree x={40} y={184} s={0.9} />
          <g transform="translate(70 40)"><g className="swing">
            <path d="M0 -40 V0" stroke="#444" strokeWidth="2" />
            <circle cx="0" cy="12" r="13" fill="#ffe066" className="bulb" />
            <rect x="-5" y="-2" width="10" height="6" fill="#999" />
          </g></g>
          <Person x={250} y={192} look={grownUp(kidLooks[6])} pose="stand" />
          <Person x={280} y={192} look={me} pose="wave" />
        </>
      ) : (
        <>
          <Sky mood="night" /><Stars /><Moon /><Ground color="#3f7a35" dark="#2f5e28" />
          <House x={30} y={182} lit={false} wall="#c58b62" />
          <Person x={230} y={192} look={grownUp(kidLooks[6])} pose="hold"
            hold={<g><rect x="-3" y="-14" width="6" height="13" fill="#fff" /><ellipse cx="0" cy="-19" rx="4" ry="7" fill="#ffb347" className="flicker" /></g>} />
          <Person x={262} y={192} look={me} pose="stand" />
          {[[150, 120], [300, 140], [330, 100]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.5" fill="#fffb96" className="firefly" style={{ animationDelay: `${i * 0.7}s` }} />
          ))}
        </>
      );
    case "poverty":
      return (
        <>
          <Sky mood="sunset" /><Sun x={60} y={60} /><Ground />
          <Tree x={330} y={186} s={0.9} />
          <rect x="140" y="152" width="90" height="10" rx="3" fill="#a86b45" />
          <rect x="148" y="160" width="6" height="26" fill="#a86b45" /><rect x="216" y="160" width="6" height="26" fill="#a86b45" />
          <ellipse cx="185" cy="146" rx="18" ry="8" fill="#555" />
          {[175, 185, 195].map((x, i) => (
            <path key={x} d={`M${x} 136 q-4 -8 0 -16 q4 -8 0 -16`} stroke="#fff" strokeWidth="2" fill="none" className="steam" style={{ animationDelay: `${i * 0.5}s` }} />
          ))}
          <Person x={110} y={192} look={grownUp(kidLooks[6])} pose="hold" hold={<circle cx="0" cy="-4" r="5" fill="#f5deb3" />} />
          <Person x={255} y={192} look={me} pose="stand" flip />
          <Person x={285} y={192} look={grownUp(kidLooks[7])} pose="stand" flip />
          <g className="roll"><circle cx="0" cy="198" r="7" fill="#ffd23f" stroke="#c99a00" /></g>
        </>
      );
    case "school":
      return good ? (
        <>
          <Sky mood="day" /><Sun x={50} /><Cloud y={40} delay={-3} /><Ground /><Flowers />
          <g transform="translate(220 182)">
            <rect x="0" y="-80" width="120" height="80" rx="4" fill="#f9d56e" />
            <polygon points="-6,-78 60,-110 126,-78" fill="#e17055" />
            <rect x="50" y="-40" width="20" height="40" fill="#8d5a3b" />
            <rect x="12" y="-66" width="22" height="18" fill="#bde0fe" /><rect x="86" y="-66" width="22" height="18" fill="#bde0fe" />
            <path d="M60 -110 V-140" stroke="#555" strokeWidth="2" />
            <path d="M60 -140 h22 v12 h-22z" fill="#ff6b9a" className="flag-wave" />
            <text x="60" y="-82" fontSize="9" textAnchor="middle" fill="#2b2d42" fontWeight="700">SCHOOL</text>
          </g>
          <Person x={150} y={192} look={me} pose={walkOrStand} className="walk-in" backpack="#ff6b9a" />
          <Person x={110} y={192} look={kid(2, age)} pose={walkOrStand} className="walk-in" backpack="#5be0ff" />
          <Emoji x={90} y={110} e="A" delay={0.5} /><Emoji x={120} y={90} e="B" delay={1.2} /><Emoji x={60} y={80} e="C" delay={1.9} /><Emoji x={100} y={60} e="✏️" delay={2.6} />
        </>
      ) : (
        <>
          <Sky mood="day" /><Sun x={300} /><Ground />
          <House x={20} y={182} wall="#e0a36b" />
          <Tree x={300} y={186} fruit="#ff9f43" />
          <Person x={170} y={192} look={grownUp(kidLooks[6])} pose="walk" className="walk-slow" />
          <Person x={210} y={192} look={me} pose="walk" className="walk-slow"
            hat={<ellipse cx="0" cy="2" rx="14" ry="6" fill="#d4a373" stroke="#a47148" />} />
          <Emoji x={280} y={60} e="🐦" cls="fly-bird" />
        </>
      );
    case "internet":
      return good ? (
        <>
          <Sky mood="dusk" /><Stars /><Ground color="#6fbf54" dark="#4f9a3e" />
          <Person x={180} y={194} look={me} pose="hold" hold={<g><rect x="-5" y="-16" width="10" height="16" rx="2" fill="#2b2d42" /><rect x="-3.5" y="-14.5" width="7" height="11" fill="#5be0ff" /></g>} />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${185 - i * 9} ${78 - i * 7} Q197 ${64 - i * 12} ${209 + i * 9} ${78 - i * 7}`} stroke="#5be0ff" strokeWidth="4"
              fill="none" strokeLinecap="round" className="pulse" style={{ animationDelay: `${i * 0.25}s` }} />
          ))}
          {["😂", "❤️", "👍", "🔥", "🎉"].map((e, i) => <Emoji key={e} x={90 + i * 45} y={120} e={e} delay={0.6 + i * 0.5} />)}
        </>
      ) : (
        <>
          <Sky mood="day" /><Sun /><Cloud y={40} /><Ground />
          <rect x="320" y="120" width="6" height="62" fill="#fff" /><rect x="320" y="120" width="30" height="6" fill="#fff" />
          <Person x={110} y={194} look={me} pose="cheer" />
          <Person x={250} y={194} look={kid(3, age)} pose="cheer" flip />
          <g className="ball-arc"><circle cx="0" cy="0" r="9" fill="#fff" stroke="#2b2d42" strokeWidth="2" /><path d="M-4 -3 L0 -6 L4 -3 L2 2 L-2 2Z" fill="#2b2d42" /></g>
        </>
      );
    case "graduate":
      return good ? (
        <>
          <Sky mood="day" /><Sun x={50} /><Ground /><Flowers /><Confetti />
          <Person x={180} y={194} look={me} pose="cheer" gown hat={<g><rect x="-14" y="-4" width="28" height="5" fill="#2b2d42" /><rect x="-8" y="0" width="16" height="6" fill="#2b2d42" /><path d="M12 -2 v10" stroke="#ffd23f" strokeWidth="2" /></g>} />
          <Person x={110} y={194} look={kid(1, age)} pose="cheer" gown />
          <Person x={250} y={194} look={kid(4, age)} pose="cheer" gown flip />
          {[[120, 0], [180, 0.4], [250, 0.8]].map(([x, delay]) => (
            <g key={x} transform={`translate(${x} 70)`}>
              <g className="toss" style={{ animationDelay: `${delay}s` }}>
                <rect x="-12" y="-4" width="24" height="6" fill="#2b2d42" />
                <rect x="-7" y="2" width="14" height="7" fill="#2b2d42" />
                <path d="M10 -1 V12" stroke="#ffd23f" strokeWidth="2" />
              </g>
            </g>
          ))}
        </>
      ) : (
        <>
          <Sky mood="office" />
          <rect x="0" y="172" width={W} height="48" fill="#c9a27a" />
          <rect x="30" y="40" width="70" height="50" rx="4" fill="#bde0fe" stroke="#fff" strokeWidth="4" />
          <rect x="200" y="140" width="90" height="12" rx="3" fill="#6d4c41" /><rect x="210" y="150" width="8" height="30" fill="#6d4c41" /><rect x="272" y="150" width="8" height="30" fill="#6d4c41" />
          <Person x={180} y={190} look={me} pose="hammer" hold={<g><rect x="-2" y="-2" width="4" height="16" fill="#8d5a3b" transform="rotate(90)" /><rect x="10" y="-7" width="8" height="14" rx="2" fill="#777" /></g>} />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M215 138 l${-10 + i * 7} -12`} stroke="#ffd23f" strokeWidth="2" className="spark" style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
          <Emoji x={300} y={80} e="🔧" size={30} cls="bob-slow" />
        </>
      );
    case "love":
      return (
        <>
          <Sky mood="sunset" /><Sun x={180} y={120} /><Ground color="#7bd65a" /><Flowers />
          <Tree x={40} y={186} /><Tree x={330} y={186} s={0.9} />
          <Person x={158} y={194} look={me} pose={walkOrStand} className="walk-to-center-l" />
          <Person x={202} y={194} look={mate} pose={walkOrStand} flip className="walk-to-center-r" />
          {[[180, 110, 1.6], [165, 95, 2.0], [195, 85, 2.4], [180, 70, 2.8]].map(([x, y, delay], i) => (
            <Heart key={i} x={x} y={y} delay={delay} s={1.3} />
          ))}
        </>
      );
    case "heartbreak":
      return (
        <>
          <Sky mood="gray" /><Ground color="#8fb97c" dark="#6f9a5e" />
          <Sun x={310} y={46} cls="sun-peek" />
          <Person x={180} y={194} look={me} pose="stand" mood="sad" />
          <g transform="translate(180 50)">
            <ellipse cx="0" cy="0" rx="44" ry="16" fill="#9aa5b5" /><ellipse cx="-20" cy="-8" rx="22" ry="14" fill="#9aa5b5" />
            {[-30, -15, 0, 15, 30].map((x, i) => (
              <path key={x} d={`M${x} 18 l-3 12`} stroke="#5b8cff" strokeWidth="2" className="rain" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </g>
          <g transform="translate(255 120) scale(2)">
            <path className="split-l" d="M0 6 C-10 -2 -10 -12 -3 -12 C0 -12 0 -9 0 -8 L-2 -3 L1 1 Z" fill="#ff6b9a" />
            <path className="split-r" d="M0 6 C10 -2 10 -12 3 -12 C0 -12 0 -9 0 -8 L-2 -3 L1 1 Z" fill="#ff6b9a" />
          </g>
          <Emoji x={110} y={120} e="🍦" size={26} cls="bob-slow" />
        </>
      );
    case "single":
      return (
        <>
          <Sky mood="day" /><Sun /><Cloud y={60} /><Ground /><Flowers />
          <Tree x={320} y={186} s={0.9} fruit="#ff6b9a" />
          <Person x={120} y={194} look={me} pose="walk" className="walk-slow" hold={<rect x="-8" y="2" width="16" height="20" rx="3" fill="#e17055" />} />
          <g className="plane"><text x="0" y="50" fontSize="30">✈️</text></g>
          <Emoji x={230} y={140} e="📸" delay={1} /><Emoji x={260} y={120} e="🌴" delay={1.6} /><Emoji x={290} y={140} e="🗺️" delay={2.2} />
        </>
      );
    case "job": {
      const n = d.rejections || 0;
      return (
        <>
          <Sky mood="office" />
          <rect x="0" y="172" width={W} height="48" fill="#b8a48a" />
          <rect x="250" y="30" width="80" height="60" rx="4" fill="#bde0fe" stroke="#fff" strokeWidth="4" />
          <rect x="30" y="50" width="12" height="40" rx="2" fill="#4caf50" /><circle cx="36" cy="44" r="14" fill="#66bb6a" />
          <Person x={255} y={182} look={grownUp(partner, 45)} pose="stand" flip />
          <rect x="200" y="132" width="110" height="12" rx="3" fill="#6d4c41" /><rect x="210" y="142" width="8" height="38" fill="#6d4c41" /><rect x="292" y="142" width="8" height="38" fill="#6d4c41" />
          <rect x="230" y="124" width="22" height="8" fill="#fff" />
          {d.career && <Emoji x={300} y={124} e={{ tech: "💻", medicine: "🩺", business: "📈", arts: "🎨" }[d.career]} size={22} />}
          <Person x={120} y={192} look={me} pose="stand" mood={arrived ? "happy" : undefined} />
          {[...Array(n)].map((_, i) => (
            <g key={i} transform="translate(180 70) rotate(-12)">
              <g className="stamp" style={{ animationDelay: `${0.6 + i * 1.8}s` }}>
                <rect x="-62" y="-20" width="124" height="40" rx="8" fill="none" stroke="#e63946" strokeWidth="5" />
                <text x="0" y="10" textAnchor="middle" fontSize="26" fontWeight="800" fill="#e63946">REJECTED</text>
              </g>
            </g>
          ))}
          <g transform="translate(180 70) rotate(-8)">
            <g className="stamp-final" style={{ animationDelay: `${0.6 + n * 1.8}s` }}>
              <rect x="-58" y="-22" width="116" height="44" rx="8" fill="#e9fbe5" stroke="#2f9e44" strokeWidth="5" />
              <text x="0" y="11" textAnchor="middle" fontSize="28" fontWeight="800" fill="#2f9e44">HIRED!</text>
            </g>
          </g>
        </>
      );
    }
    case "income":
      return (
        <>
          <Sky mood="day" /><Sun x={50} /><Ground /><Flowers />
          <Person x={180} y={194} look={me} pose="cheer" />
          <g transform="translate(180 96)"><rect x="-22" y="0" width="44" height="28" rx="6" fill="#8d5a3b" /><rect x="-22" y="0" width="44" height="8" rx="3" fill="#a86b45" /></g>
          {[...Array(8)].map((_, i) => (
            <g key={i} transform={`translate(${150 + (i % 4) * 20} -10)`}>
              <g className="coin-drop" style={{ animationDelay: `${i * 0.35}s` }}>
                <circle r="8" fill="#ffd23f" stroke="#c99a00" strokeWidth="2" /><text y="4" fontSize="10" textAnchor="middle" fill="#8a6500" fontWeight="700">$</text>
              </g>
            </g>
          ))}
          {d.salary && (
            <text x="296" y="70" textAnchor="middle" fontSize="18" fontWeight="800" fill="#2f9e44" className="pop-late">${d.salary.toLocaleString()}/yr</text>
          )}
        </>
      );
    case "wedding":
      return (
        <>
          <Sky mood="day" /><Sun x={320} /><Ground /><Flowers />
          <path d="M120 188 V100 Q180 40 240 100 V188" stroke="#fff" strokeWidth="8" fill="none" />
          {[...Array(9)].map((_, i) => {
            const t = (i / 8) * Math.PI;
            return <circle key={i} cx={180 - 60 * Math.cos(t)} cy={100 - 50 * Math.sin(t)} r="7" fill={["#ff6b9a", "#ffd23f", "#fff"][i % 3]} />;
          })}
          <Person x={162} y={194} look={me} pose={arrived ? "cheer" : "stand"} />
          <Person x={200} y={194} look={mate} pose={arrived ? "cheer" : "stand"} flip />
          <Heart x={181} y={112} delay={0.5} s={1.4} cls="beat" />
          <Emoji x={60} y={70} e="🔔" size={26} cls="swing-bell" /><Emoji x={300} y={110} e="🔔" size={26} cls="swing-bell" />
          {[...Array(14)].map((_, i) => (
            <ellipse key={i} cx={(i * 29) % W} cy="-6" rx="3" ry="5" fill="#ffb3c7" className="fall" style={{ animationDelay: `${(i % 7) * 0.3}s` }} />
          ))}
        </>
      );
    case "kids": {
      const n = Math.min(d.kids || 1, 6);
      return (
        <>
          <Sky mood="day" /><Sun /><Cloud y={40} delay={-4} /><Ground /><Flowers />
          <House x={8} y={182} s={0.85} />
          <Person x={110} y={194} look={me} pose="wave" />
          <Person x={142} y={194} look={mate} pose="stand" flip />
          {[...Array(n)].map((_, i) => (
            <Person key={i} x={182 + i * 28} y={194} look={kid(i, 2 + i * 2)} pose="cheer" className="hop-in" />
          ))}
          <g className="stork-across"><g transform="translate(0 50)"><MiniStork /></g></g>
        </>
      );
    }
    case "nokids":
      return (
        <>
          <Sky mood="day" /><Sun /><Ground /><Flowers />
          <Tree x={60} y={186} />
          <rect x="140" y="160" width="110" height="9" rx="4" fill="#a86b45" /><rect x="148" y="166" width="6" height="22" fill="#a86b45" /><rect x="236" y="166" width="6" height="22" fill="#a86b45" />
          <rect x="140" y="138" width="110" height="7" rx="3" fill="#a86b45" />
          <Person x={172} y={178} look={me} pose="sit" /><Person x={218} y={178} look={mate} pose="sit" flip />
          <g transform="translate(295 186)">
            <ellipse cx="0" cy="-10" rx="18" ry="10" fill="#d4a373" /><circle cx="16" cy="-20" r="9" fill="#d4a373" />
            <ellipse cx="20" cy="-27" rx="3" ry="6" fill="#8d5a3b" /><circle cx="19" cy="-21" r="1.5" fill="#2b2d42" />
            <path className="wag" d="M-18 -12 q-10 -8 -6 -16" stroke="#d4a373" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
          <Emoji x={195} y={80} e="💤" delay={0.5} />
        </>
      );
    case "career":
      return good ? (
        <>
          <Sky mood="day" /><Sun x={50} /><Ground />
          <path d="M40 170 L110 140 L170 150 L240 90 L310 50" stroke="#2f9e44" strokeWidth="6" fill="none" strokeLinecap="round" className="draw-line" />
          <polygon points="310,40 322,58 300,56" fill="#2f9e44" className="pop-late" />
          <Person x={200} y={194} look={me} pose="cheer" />
          <Emoji x={150} y={80} e="⭐" delay={1} /><Emoji x={260} y={100} e="⭐" delay={1.5} /><Emoji x={210} y={60} e="🏆" delay={2} size={28} />
        </>
      ) : (
        <>
          <Sky mood="gray" /><Ground color="#8fb97c" dark="#6f9a5e" />
          <Sun x={300} y={46} cls="sun-peek" />
          <Person x={130} y={194} look={me} pose="carry" className="walk-slow"
            hold={<g><rect x="-14" y="-10" width="28" height="20" fill="#c9a27a" /><rect x="-8" y="-18" width="7" height="9" fill="#8be36b" /><circle cx="6" cy="-13" r="4" fill="#ff6b9a" /></g>} />
          <path d="M250 150 Q280 90 320 120" stroke="#ffd23f" strokeWidth="5" fill="none" className="draw-line late" />
          <Emoji x={320} y={110} e="💪" size={26} delay={2.5} cls="pop-late" />
        </>
      );
    case "grandkids": {
      const n = Math.min(d.grandkids || 2, 6);
      return (
        <>
          <Sky mood="day" /><Sun /><Cloud y={36} /><Ground /><Flowers />
          <House x={250} y={182} s={0.85} />
          <Person x={60} y={194} look={me} pose="wave" />
          {[...Array(n)].map((_, i) => (
            <Person key={i} x={105 + i * 24} y={194} look={kid(i + 1, 3 + (i % 4) * 2)} pose="cheer" className="hop" />
          ))}
          <Heart x={70} y={100} delay={0.8} /><Heart x={150} y={90} delay={1.4} /><Heart x={210} y={100} delay={2} />
        </>
      );
    }
    case "old":
      return d.rich ? (
        <>
          <Sky mood="sunset" /><Sun x={300} y={70} cls="setting" /><Ground /><Flowers />
          <Mansion x={14} y={182} />
          <RockingChair x={235} y={190} look={me} />
          {[[200, 60], [320, 120], [180, 110]].map(([x, y], i) => <Emoji key={i} x={x} y={y} e="✨" delay={i * 0.6} />)}
          <g transform="translate(318 150)">
            <g className="pop-late">
              <path d="M-12 -30 h24 v10 a12 12 0 0 1 -24 0z" fill="#ffd23f" /><rect x="-3" y="-8" width="6" height="10" fill="#ffd23f" /><rect x="-10" y="2" width="20" height="5" fill="#c99a00" />
              <text y="20" fontSize="10" textAnchor="middle" fontWeight="800" fill="#fff" stroke="#c0392b" strokeWidth="0.6">LEGACY</text>
            </g>
          </g>
        </>
      ) : (
        <>
          <Sky mood="sunset" /><Sun x={300} y={70} cls="setting" /><Ground /><Flowers />
          <House x={14} y={182} s={0.9} wall="#e0a36b" roof="#b5651d" />
          <RockingChair x={165} y={190} look={me} />
          {[...Array(Math.min(d.grandkids || d.kids || 0, 4))].map((_, i) => (
            <Person key={i} x={235 + i * 28} y={194} look={kid(i, 5 + i)} pose="cheer" className="hop" />
          ))}
          <Heart x={180} y={90} delay={1} /><Heart x={260} y={100} delay={1.8} />
        </>
      );
    case "firstword":
      return (
        <>
          <Sky mood="day" /><Sun /><Cloud y={40} /><Ground /><Flowers />
          <House x={14} y={182} s={0.85} />
          <Person x={150} y={194} look={grownUp(kidLooks[6])} pose={arrived ? "cheer" : "stand"} />
          <Person x={262} y={194} look={grownUp(kidLooks[7])} pose={arrived ? "cheer" : "stand"} flip />
          <Person x={206} y={194} look={me} pose="wave" />
          <g transform="translate(206 96)">
            <g className="pop-late">
              <rect x="-38" y="-20" width="76" height="30" rx="12" fill="#fff" />
              <path d="M-6 10 L0 20 L6 10Z" fill="#fff" />
              <text y="1" fontSize="13" fontWeight="800" textAnchor="middle" fill="#2b2d42">{d.word || "Mama!"}</text>
            </g>
          </g>
          <Heart x={150} y={80} delay={2.4} /><Heart x={262} y={84} delay={2.7} />
        </>
      );
    case "bestfriend":
      return (
        <>
          <Sky mood="day" /><Sun x={50} /><Cloud y={34} delay={-5} /><Ground /><Flowers />
          <Tree x={320} y={186} fruit="#ff6b6b" />
          <Person x={150} y={194} look={me} pose={walkOrStand} className="walk-to-center-l" />
          <Person x={205} y={194} look={kid(3, age)} pose={walkOrStand} flip className="walk-to-center-r" />
          <g className="ball-arc"><circle cx="0" cy="0" r="8" fill="#ff6b9a" stroke="#fff" strokeWidth="2" /></g>
          <Emoji x={178} y={92} e="🤝" size={30} delay={2.6} cls="pop-late" />
          <Heart x={160} y={110} delay={3} /><Heart x={196} y={104} delay={3.4} />
        </>
      );
    case "birthday":
      return (
        <>
          <Sky mood="dusk" /><Stars /><Ground color="#6fbf54" dark="#4f9a3e" /><Confetti n={18} />
          <rect x="130" y="150" width="100" height="10" rx="3" fill="#a86b45" />
          <rect x="140" y="158" width="6" height="28" fill="#a86b45" /><rect x="214" y="158" width="6" height="28" fill="#a86b45" />
          <g transform="translate(180 150)">
            <rect x="-24" y="-26" width="48" height="26" rx="4" fill="#ff9ec7" /><rect x="-24" y="-26" width="48" height="7" rx="3" fill="#fff" />
            {[-14, -4, 6, 16].map((x) => (
              <g key={x}><rect x={x - 1.5} y="-38" width="3" height="12" fill="#5be0ff" /><ellipse cx={x} cy="-41" rx="2.5" ry="4" fill="#ffb347" className="flicker" /></g>
            ))}
          </g>
          <Person x={100} y={194} look={me} pose="cheer" />
          <Person x={260} y={194} look={kid(1, age)} pose="cheer" flip />
          <Person x={295} y={194} look={kid(2, age - 1)} pose="wave" flip />
          {[[40, 70, "#ff6b9a"], [320, 60, "#5be0ff"], [70, 40, "#ffd23f"]].map(([x, y, c], i) => (
            <g key={i} transform={`translate(${x} ${y})`}><g className="bob-slow" style={{ animationDelay: `${i * 0.4}s` }}>
              <ellipse cx="0" cy="0" rx="12" ry="15" fill={c} /><path d="M0 15 q-4 12 2 24" stroke="#fff" strokeWidth="1.5" fill="none" />
            </g></g>
          ))}
        </>
      );
    case "hobby": {
      const prop = { football: "⚽", music: "🎸", art: "🎨", reading: "📚" }[d.hobby] || event.icon;
      const won = d.win;
      return (
        <>
          <Sky mood={d.win === false ? "gray" : "day"} /><Sun x={50} /><Ground /><Flowers />
          {d.hobby === "football" && (<><rect x="300" y="120" width="5" height="64" fill="#fff" /><rect x="300" y="120" width="40" height="5" fill="#fff" /><rect x="340" y="120" width="5" height="64" fill="#fff" /></>)}
          {d.hobby === "music" && (<><rect x="230" y="150" width="120" height="36" fill="#6c5ce7" /><path d="M230 150 h120 v-60 h-120z" fill="#2b2d42" opacity="0.4" /></>)}
          {d.hobby === "art" && (<g transform="translate(260 186)"><path d="M-20 0 L0 -70 L20 0 M0 -70 V0" stroke="#a86b45" strokeWidth="4" /><rect x="-26" y="-70" width="52" height="40" fill="#fff" stroke="#a86b45" strokeWidth="2" /><circle cx="-8" cy="-52" r="7" fill="#ffd23f" /><path d="M-22 -36 L0 -50 L22 -36" fill="#8be36b" /></g>)}
          {d.hobby === "reading" && (<g transform="translate(270 186)">{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={-22 + (i % 2) * 4} y={-10 - i * 10} width="44" height="9" rx="2" fill={["#ff6b9a", "#5b8cff", "#ffd23f", "#8be36b", "#b46bff"][i]} />)}</g>)}
          <Person x={150} y={194} look={me} pose={won ? "cheer" : won === false ? "stand" : "wave"} mood={won === false ? "sad" : undefined} />
          <Emoji x={200} y={120} e={prop} size={40} cls={d.hobby === "football" ? "boing" : "bob-slow"} />
          {won && <><Confetti n={14} /><Emoji x={150} y={70} e="🏆" size={32} delay={1.2} cls="pop-late" /></>}
        </>
      );
    }
    case "exam":
      return (
        <>
          <Sky mood="office" />
          <rect x="0" y="172" width={W} height="48" fill="#c9a27a" />
          <rect x="40" y="30" width="80" height="54" rx="4" fill="#2f6f5e" stroke="#8d5a3b" strokeWidth="4" />
          <text x="80" y="62" fontSize="12" fill="#fff" textAnchor="middle" fontWeight="700">EXAM</text>
          <rect x="150" y="140" width="120" height="10" rx="3" fill="#6d4c41" /><rect x="160" y="148" width="7" height="34" fill="#6d4c41" /><rect x="253" y="148" width="7" height="34" fill="#6d4c41" />
          <rect x="196" y="132" width="30" height="8" fill="#fff" />
          <Person x={210} y={190} look={me} pose={good ? "cheer" : "stand"} mood={good ? "happy" : "sad"} />
          <g transform="translate(300 90)"><g className="pop-late">
            <circle r="26" fill={good ? "#8be36b" : "#ff8fa3"} />
            <text y="9" fontSize="24" fontWeight="800" textAnchor="middle" fill="#fff">{good ? "A+" : "F"}</text>
          </g></g>
          {good ? <Confetti n={10} /> : <Emoji x={250} y={70} e="😵‍💫" delay={0.5} />}
        </>
      );
    case "abroad":
      return (
        <>
          <Sky mood="day" /><Sun x={320} /><Cloud y={50} /><Cloud y={90} delay={-8} s={0.7} /><Ground />
          {/* a city skyline far away */}
          {[[200, 60], [225, 90], [250, 70], [275, 110], [300, 80], [325, 95]].map(([x, h], i) => (
            <rect key={i} x={x} y={182 - h} width="22" height={h} fill={["#9aa5b5", "#b8c2d0", "#8a98ad"][i % 3]} />
          ))}
          <Person x={110} y={194} look={me} pose="walk" className="walk-slow" hold={<rect x="-8" y="2" width="16" height="20" rx="3" fill="#e17055" />} />
          <g className="plane"><text x="0" y="40" fontSize="30">✈️</text></g>
          <Emoji x={160} y={110} e="🗺️" delay={1} /><Emoji x={60} y={90} e="🧳" delay={1.6} />
        </>
      );
    case "house":
      return (
        <>
          <Sky mood="day" /><Sun /><Cloud y={34} /><Ground /><Flowers />
          {d.kind === 1 ? (
            <g transform="translate(40 182)">
              <rect x="0" y="-130" width="110" height="130" fill="#b8c2d0" />
              {[...Array(12)].map((_, i) => <rect key={i} x={12 + (i % 3) * 32} y={-118 + Math.floor(i / 3) * 30} width="20" height="18" fill={i % 4 ? "#ffe066" : "#3d4a6b"} />)}
            </g>
          ) : d.kind === 2 && !d.ok ? (
            <g transform="translate(40 182)"><rect x="0" y="-50" width="100" height="50" fill="#d9a07a" /><rect x="0" y="-50" width="100" height="6" fill="#a86b45" />{[10, 40, 70].map((x) => <rect key={x} x={x} y="-80" width="6" height="30" fill="#a86b45" />)}</g>
          ) : (
            <House x={40} y={182} s={1.1} />
          )}
          {d.kind === 0 && d.ok && (
            <g transform="translate(170 120)"><g className="pop-late"><rect x="-26" y="-14" width="52" height="24" rx="4" fill="#e63946" /><text y="4" fontSize="12" fontWeight="800" textAnchor="middle" fill="#fff">SOLD!</text></g></g>
          )}
          <Person x={230} y={194} look={me} pose={good === false ? "stand" : "cheer"} mood={good === false ? "sad" : undefined}
            hold={d.ok && d.kind !== 1 ? <text x="-6" y="4" fontSize="14">🔑</text> : undefined} />
          {d.partner && <Person x={265} y={194} look={mate} pose="wave" flip />}
        </>
      );
    case "charity":
      return (
        <>
          <Sky mood="sunset" /><Sun x={300} y={70} /><Ground /><Flowers />
          <House x={14} y={182} s={0.85} wall="#f9d56e" roof="#e17055" />
          <Person x={150} y={194} look={me} pose="wave" />
          {[0, 1, 2, 3].map((i) => <Person key={i} x={200 + i * 30} y={194} look={kid(i + 2, 7 + i)} pose="cheer" className="hop" />)}
          <Heart x={150} y={90} delay={0.8} /><Heart x={230} y={80} delay={1.4} /><Heart x={290} y={96} delay={2} />
          <Emoji x={90} y={70} e="💛" size={30} delay={1} />
        </>
      );
    case "retire":
      return (
        <>
          <Sky mood="sunset" /><Sun x={280} y={110} cls="setting" />
          <rect x="0" y="150" width={W} height="40" fill="#4fb3d9" />
          <path d={`M0 165 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0`} stroke="#fff" strokeWidth="2" fill="none" opacity="0.6" className="sway" />
          <rect x="0" y="182" width={W} height="40" fill="#f3d9a4" />
          <g transform="translate(110 186)"><path d="M0 0 V-80" stroke="#8d5a3b" strokeWidth="4" /><path d="M-50 -70 Q0 -110 50 -70 Z" fill="#ff6b9a" /></g>
          <rect x="130" y="168" width="70" height="8" rx="3" fill="#ffd23f" transform="rotate(-10 165 172)" />
          <Person x={165} y={180} look={me} pose="sit" />
          <Emoji x={230} y={160} e="🍹" size={22} />
          <Emoji x={300} y={60} e="🕊️" cls="fly-bird" />
        </>
      );
    case "moment":
      return (
        <>
          <Sky mood="day" /><Sun /><Ground /><Flowers />
          <Person x={140} y={194} look={me} pose="cheer" />
          {(d.props || [event.icon]).map((e, i) => <Emoji key={i} x={220 + i * 40} y={140 - (i % 2) * 30} e={e} size={i === 0 ? 50 : 26} cls={i === 0 ? "boing" : "float"} delay={i * 0.5} />)}
        </>
      );
    case "surprise":
      return (
        <>
          <Sky mood={good === false ? "gray" : "day"} /><Ground /><Flowers />
          <g transform="translate(230 110)">
            <g className="sun">
              {[...Array(12)].map((_, i) => (
                <rect key={i} x="-6" y="-120" width="12" height="90" rx="6" fill="#fff" opacity="0.28" transform={`rotate(${i * 30})`} />
              ))}
            </g>
          </g>
          <Person x={110} y={194} look={me} pose={good === false ? "stand" : "cheer"} mood={good === false ? "sad" : undefined} />
          <Emoji x={230} y={134} e={event.icon} size={68} cls="boing" />
          {good === false ? (
            <g transform="translate(110 40)">
              <ellipse cx="0" cy="0" rx="34" ry="13" fill="#9aa5b5" /><ellipse cx="-14" cy="-7" rx="17" ry="11" fill="#9aa5b5" />
              {[-20, -8, 4, 16].map((x, i) => (
                <path key={x} d={`M${x} 14 l-3 11`} stroke="#5b8cff" strokeWidth="2" className="rain" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </g>
          ) : (
            <Confetti n={16} />
          )}
          <Emoji x={305} y={60} e={good === false ? "😬" : "🤩"} delay={0.8} />
        </>
      );
    case "choice":
      return (
        <>
          <Sky mood="dusk" /><Stars /><Ground color="#6fbf54" dark="#4f9a3e" />
          <Person x={180} y={196} look={me} pose="stand" />
          {event.options.map((o, i) => {
            const n = event.options.length;
            const xs = n === 2 ? [95, 265] : n === 3 ? [70, 180, 290] : [50, 133, 227, 310];
            const r = n > 3 ? 34 : 40;
            return (
              <g key={i} transform={`translate(${xs[i]} ${n === 3 && i === 1 ? 48 : 64})`}>
                <g className="think" style={{ animationDelay: `${i * 0.5}s` }}>
                  <ellipse cx="0" cy="0" rx={r} ry={r * 0.78} fill="#fff" />
                  <text y="12" fontSize={n > 3 ? 30 : 36} textAnchor="middle">{o.emoji}</text>
                </g>
              </g>
            );
          })}
          <circle cx="160" cy="108" r="5" fill="#fff" /><circle cx="200" cy="108" r="5" fill="#fff" />
          {event.options.length === 2 && <Emoji x={180} y={64} e="❓" size={30} cls="bob-slow" />}
        </>
      );
    default:
      return (
        <>
          <Sky mood="day" /><Sun /><Ground />
          <Emoji x={180} y={130} e={event.icon} size={60} cls="bob-slow" />
        </>
      );
  }
}

export default function Scene({ event, ctx }) {
  // Walkers stop and stand once they arrive
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    setArrived(false);
    const t = setTimeout(() => setArrived(true), 2600);
    return () => clearTimeout(t);
  }, [event]);
  return (
    <svg className="scene" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={event.title}>
      {scene(event, ctx, arrived)}
    </svg>
  );
}

// How long each scene plays in the movie (the job scene waits for all its stamps).
export function sceneDuration(event) {
  if (event.type === "job") return 4800 + (event.data?.rejections || 0) * 1800;
  if (event.type === "old") return 6500;
  return 5200;
}
