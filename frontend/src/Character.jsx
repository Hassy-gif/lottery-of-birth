// Cartoon people that grow up. Feet are at (x, y).
// Standing poses face you; "walk" turns to the side with swinging legs and arms.
import "./Character.css";

const OUTLINE = "#2b2d42";

// Body proportions for each age: toddlers have big heads, adults are tall.
export function bodyFor(age = 25) {
  if (age < 4) return { leg: 13, torso: 15, head: 11, arm: 13, w: 16 };
  if (age < 9) return { leg: 18, torso: 18, head: 11.5, arm: 16, w: 17 };
  if (age < 13) return { leg: 23, torso: 21, head: 11.8, arm: 19, w: 18 };
  if (age < 18) return { leg: 29, torso: 25, head: 12, arm: 23, w: 20 };
  if (age < 60) return { leg: 33, torso: 28, head: 12.4, arm: 26, w: 23 };
  return { leg: 30, torso: 27, head: 12.4, arm: 24, w: 24 };
}

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return `#${[c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

function Hair({ style, color, r, cy, side }) {
  const dx = side ? -r * 0.15 : 0; // in profile the hair sits further back
  switch (style) {
    case "afro":
      return <circle cx={dx} cy={cy - r * 0.25} r={r * 1.38} fill={color} />;
    case "long":
      return <rect x={-r * 1.12 + dx * 2} y={cy - r * 0.4} width={side ? r * 1.4 : r * 2.24} height={r * 2.4} rx={r * 0.8} fill={color} />;
    case "braids":
      return side ? (
        <rect x={-r * 1.05} y={cy} width={r * 0.55} height={r * 2.6} rx={r * 0.27} fill={color} />
      ) : (
        <>
          <rect x={-r * 1.15} y={cy} width={r * 0.5} height={r * 2.4} rx={r * 0.25} fill={color} />
          <rect x={r * 0.65} y={cy} width={r * 0.5} height={r * 2.4} rx={r * 0.25} fill={color} />
        </>
      );
    default:
      return null;
  }
}

function HairTop({ style, color, r, cy, side, elder }) {
  if (style === "afro") return null;
  if (elder && style === "short") {
    return <path d={`M${-r} ${cy} Q${-r} ${cy - r * 0.9} ${-r * 0.3} ${cy - r * 0.95} M${r * 0.3} ${cy - r * 0.95} Q${r} ${cy - r * 0.9} ${r} ${cy}`} stroke={color} strokeWidth={r * 0.35} fill="none" strokeLinecap="round" />;
  }
  const cap = side
    ? `M${-r * 1.02} ${cy + r * 0.2} Q${-r * 1.1} ${cy - r * 1.15} ${r * 0.3} ${cy - r * 1.05} Q${r * 0.95} ${cy - r * 0.8} ${r * 0.85} ${cy - r * 0.35} Q${r * 0.2} ${cy - r * 0.55} ${-r * 0.2} ${cy - r * 0.2} Z`
    : `M${-r * 1.05} ${cy + r * 0.1} Q${-r * 1.1} ${cy - r * 1.2} 0 ${cy - r * 1.12} Q${r * 1.1} ${cy - r * 1.2} ${r * 1.05} ${cy + r * 0.1} Q${r * 0.7} ${cy - r * 0.55} ${r * 0.1} ${cy - r * 0.5} Q${-r * 0.5} ${cy - r * 0.4} ${-r * 1.05} ${cy + r * 0.1} Z`;
  return (
    <>
      <path d={cap} fill={color} />
      {style === "bun" && <circle cx={side ? -r * 0.4 : 0} cy={cy - r * 1.25} r={r * 0.45} fill={color} />}
      {style === "curly" &&
        [-0.8, -0.4, 0, 0.4, 0.8].map((k) => <circle key={k} cx={k * r + (side ? -r * 0.15 : 0)} cy={cy - r * 0.95 + Math.abs(k) * r * 0.3} r={r * 0.32} fill={color} />)}
    </>
  );
}

function FaceFront({ r, cy, skin, mood, elder }) {
  const eye = (x) => (
    <g key={x}>
      <ellipse cx={x} cy={cy + r * 0.02} rx={r * 0.17} ry={r * 0.22} fill="#fff" />
      <g className="blink">
        <circle cx={x + r * 0.02} cy={cy + r * 0.05} r={r * 0.12} fill={OUTLINE} />
        <circle cx={x + r * 0.06} cy={cy - r * 0.01} r={r * 0.045} fill="#fff" />
      </g>
    </g>
  );
  return (
    <>
      {eye(-r * 0.38)}
      {eye(r * 0.38)}
      <path d={`M${-r * 0.55} ${cy - r * 0.32} q${r * 0.17} ${-r * 0.1} ${r * 0.32} 0 M${r * 0.23} ${cy - r * 0.32} q${r * 0.17} ${-r * 0.1} ${r * 0.32} 0`}
        stroke={shade(skin, -90)} strokeWidth={r * 0.08} fill="none" strokeLinecap="round" />
      {mood === "sad" ? (
        <path d={`M${-r * 0.22} ${cy + r * 0.5} q${r * 0.22} ${-r * 0.16} ${r * 0.44} 0`} stroke={OUTLINE} strokeWidth={r * 0.09} fill="none" strokeLinecap="round" />
      ) : mood === "happy" ? (
        <path d={`M${-r * 0.3} ${cy + r * 0.34} q${r * 0.3} ${r * 0.4} ${r * 0.6} 0 z`} fill="#8b2d3c" />
      ) : (
        <path d={`M${-r * 0.24} ${cy + r * 0.38} q${r * 0.24} ${r * 0.22} ${r * 0.48} 0`} stroke={OUTLINE} strokeWidth={r * 0.09} fill="none" strokeLinecap="round" />
      )}
      <circle cx={-r * 0.62} cy={cy + r * 0.3} r={r * 0.16} fill="#ff8fa3" opacity="0.45" />
      <circle cx={r * 0.62} cy={cy + r * 0.3} r={r * 0.16} fill="#ff8fa3" opacity="0.45" />
      {elder && (
        <g stroke={OUTLINE} strokeWidth={r * 0.07} fill="none">
          <circle cx={-r * 0.38} cy={cy + r * 0.03} r={r * 0.27} />
          <circle cx={r * 0.38} cy={cy + r * 0.03} r={r * 0.27} />
          <path d={`M${-r * 0.11} ${cy} h${r * 0.22}`} />
        </g>
      )}
    </>
  );
}

function FaceSide({ r, cy, skin, elder }) {
  return (
    <>
      <circle cx={r * 0.98} cy={cy + r * 0.12} r={r * 0.2} fill={skin} />
      <ellipse cx={r * 0.45} cy={cy} rx={r * 0.13} ry={r * 0.2} fill="#fff" />
      <circle className="blink" cx={r * 0.5} cy={cy + r * 0.03} r={r * 0.1} fill={OUTLINE} />
      <path d={`M${r * 0.3} ${cy - r * 0.32} q${r * 0.15} ${-r * 0.08} ${r * 0.3} 0`} stroke={shade(skin, -90)} strokeWidth={r * 0.08} fill="none" strokeLinecap="round" />
      <path d={`M${r * 0.5} ${cy + r * 0.45} q${r * 0.15} ${r * 0.1} ${r * 0.3} -${r * 0.05}`} stroke={OUTLINE} strokeWidth={r * 0.08} fill="none" strokeLinecap="round" />
      <circle cx={-r * 0.15} cy={cy + r * 0.08} r={r * 0.22} fill={shade(skin, -20)} />
      <circle cx={r * 0.55} cy={cy + r * 0.3} r={r * 0.14} fill="#ff8fa3" opacity="0.45" />
      {elder && <circle cx={r * 0.47} cy={cy + r * 0.02} r={r * 0.26} stroke={OUTLINE} strokeWidth={r * 0.07} fill="none" />}
    </>
  );
}

// An arm hanging from the shoulder at (x, y), rotated by `angle` degrees. `cls` adds an animation.
function Arm({ x, y, angle, len, w, skin, sleeve, cls = "", hold }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <g className={cls}>
        <rect x={-w / 2} y={-2} width={w} height={len * 0.55} rx={w / 2} fill={sleeve} />
        <rect x={-w / 2 + 0.5} y={len * 0.35} width={w - 1} height={len * 0.6} rx={(w - 1) / 2} fill={skin} />
        <circle cx="0" cy={len} r={w * 0.62} fill={skin} />
        {hold && <g transform={`translate(0 ${len}) rotate(${-angle})`}>{hold}</g>}
      </g>
    </g>
  );
}

function Leg({ x, y, len, w, pants, shoe, cls = "", side }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={cls}>
        <rect x={-w / 2} y={-1} width={w} height={len} rx={w / 2.2} fill={pants} />
        <ellipse cx={side ? w * 0.45 : 0} cy={len} rx={w * (side ? 0.95 : 0.7)} ry={w * 0.42} fill={shoe} />
      </g>
    </g>
  );
}

/**
 * pose: "stand" | "wave" | "cheer" | "hold" | "hammer" | "walk" | "carry" | "sit"
 * hold: something in the right hand (or in both hands for "carry")
 * hat: something on top of the head. backpack: a color.
 */
export default function Person({ x = 0, y = 0, look, age, pose = "stand", flip = false, s = 1, className = "", hold, hat, backpack, gown, mood }) {
  const a = age ?? look.age ?? 25;
  const b = bodyFor(a);
  const elder = a >= 60;
  const grayHair = a >= 55;
  const skin = look.skin;
  const hairColor = grayHair ? "#dcdcdc" : look.hair;
  const shirt = gown ? "#3a2d6b" : look.shirt;
  const pants = gown ? "#3a2d6b" : look.pants;
  const shoe = "#3b2f2f";
  const hipY = -b.leg;
  const neckY = hipY - b.torso;
  const shoulderY = neckY + 4;
  const r = b.head;
  const headCY = neckY - r + 2;
  const armW = b.w * 0.24;
  const legW = b.w * 0.32;
  const side = pose === "walk" || pose === "carry";
  const dress = look.dress && a >= 4 && !gown;
  const style = look.hairStyle || "short";
  const tw = side ? b.w * 0.66 : b.w;

  const torso = (
    <>
      {dress ? (
        <path d={`M${-tw / 2} ${neckY + 3} Q0 ${neckY - 1} ${tw / 2} ${neckY + 3} L${tw / 2 + b.w * 0.22} ${hipY + b.leg * 0.42} L${-tw / 2 - b.w * 0.22} ${hipY + b.leg * 0.42} Z`} fill={shirt} />
      ) : (
        <rect x={-tw / 2} y={neckY + 1} width={tw} height={b.torso + (gown ? b.leg * 0.7 : 3)} rx={tw * 0.35} fill={shirt} />
      )}
      {!dress && !gown && <rect x={-tw / 2} y={hipY - 3} width={tw} height="5" rx="2" fill={shade(pants, -25)} />}
      <path d={`M${-tw * 0.22} ${neckY + 2} q${tw * 0.22} ${tw * 0.25} ${tw * 0.44} 0`} fill={shade(shirt, -30)} />
    </>
  );

  const head = (
    <>
      <Hair style={style} color={hairColor} r={r} cy={headCY} side={side} />
      <rect x={-r * 0.28} y={neckY - 3} width={r * 0.56} height="6" fill={shade(skin, -15)} />
      {!side && <circle cx={-r * 0.97} cy={headCY + r * 0.1} r={r * 0.24} fill={shade(skin, -15)} />}
      {!side && <circle cx={r * 0.97} cy={headCY + r * 0.1} r={r * 0.24} fill={shade(skin, -15)} />}
      <circle cx={side ? r * 0.08 : 0} cy={headCY} r={r} fill={skin} />
      {side ? <FaceSide r={r} cy={headCY} skin={skin} elder={elder} /> : <FaceFront r={r} cy={headCY} skin={skin} mood={mood || (pose === "cheer" ? "happy" : "smile")} elder={elder} />}
      <HairTop style={style} color={hairColor} r={r} cy={headCY} side={side} elder={elder} />
      {hat && <g transform={`translate(0 ${headCY - r * 0.95})`}>{hat}</g>}
    </>
  );

  let content;
  if (side) {
    const carry = pose === "carry";
    content = (
      <g className="walk-bob">
        <Leg x={0} y={hipY} len={b.leg} w={legW} pants={shade(pants, -25)} shoe={shade(shoe, -10)} cls="stride-b" side />
        {!carry && <Arm x={-1} y={shoulderY} angle={0} len={b.arm} w={armW} skin={shade(skin, -20)} sleeve={shade(shirt, -25)} cls="swing-b" />}
        {backpack && <rect x={-tw / 2 - b.w * 0.32} y={shoulderY - 1} width={b.w * 0.42} height={b.torso * 0.8} rx="4" fill={backpack} />}
        <Leg x={0} y={hipY} len={b.leg} w={legW} pants={pants} shoe={shoe} cls="stride-a" side />
        {torso}
        {head}
        {carry ? (
          <>
            <Arm x={2} y={shoulderY} angle={-75} len={b.arm} w={armW} skin={skin} sleeve={shirt} />
            {hold && <g transform={`translate(${tw / 2 + b.w * 0.45} ${shoulderY + b.torso * 0.35})`}>{hold}</g>}
          </>
        ) : (
          <Arm x={1} y={shoulderY} angle={0} len={b.arm} w={armW} skin={skin} sleeve={shirt} cls="swing-a" hold={hold} />
        )}
      </g>
    );
  } else {
    const sx = tw / 2 + armW * 0.35;
    const left = { stand: 12, wave: 12, cheer: 150, hold: 12, hammer: 12, sit: 30 }[pose] ?? 12;
    const right = { stand: -12, wave: -150, cheer: -150, hold: -55, hammer: -60, sit: -30 }[pose] ?? -12;
    const rightCls = pose === "wave" ? "arm-waving" : pose === "hammer" ? "arm-hammering" : pose === "cheer" ? "arm-cheer" : "";
    const sitting = pose === "sit";
    content = (
      <g className={pose === "cheer" ? "jump" : "breathe"}>
        {sitting ? (
          <>
            <rect x={-b.w * 0.45} y={hipY - 2} width={b.leg * 0.75} height={legW} rx={legW / 2} fill={pants} transform={`rotate(0)`} />
            <Leg x={b.leg * 0.25} y={hipY + legW / 2} len={b.leg * 0.65} w={legW} pants={pants} shoe={shoe} />
            <Leg x={-b.w * 0.1} y={hipY + legW / 2} len={b.leg * 0.65} w={legW} pants={shade(pants, -15)} shoe={shoe} />
          </>
        ) : (
          <>
            <Leg x={-b.w * 0.2} y={hipY} len={b.leg} w={legW} pants={pants} shoe={shoe} />
            <Leg x={b.w * 0.2} y={hipY} len={b.leg} w={legW} pants={pants} shoe={shoe} />
          </>
        )}
        <Arm x={-sx} y={shoulderY} angle={left} len={b.arm} w={armW} skin={skin} sleeve={shirt} cls={pose === "cheer" ? "arm-cheer-l" : ""} />
        {torso}
        {backpack && <path d={`M${-tw * 0.35} ${shoulderY} v${b.torso * 0.55} M${tw * 0.35} ${shoulderY} v${b.torso * 0.55}`} stroke={backpack} strokeWidth="3" strokeLinecap="round" />}
        <Arm x={sx} y={shoulderY} angle={right} len={b.arm} w={armW} skin={skin} sleeve={shirt} cls={rightCls} hold={hold} />
        {head}
        {elder && !sitting && (
          <path d={`M${-sx - 4} ${shoulderY + b.arm} L${-sx - 6} 0`} stroke="#8d5a3b" strokeWidth="3" strokeLinecap="round" />
        )}
      </g>
    );
  }

  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <g className={className}>{content}</g>
    </g>
  );
}
