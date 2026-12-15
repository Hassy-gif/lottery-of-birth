import { useEffect, useRef, useState } from "react";
import { sfx } from "./effects.js";

// Quick tap games. Good items give +1, bad items take 1 away.
const GAMES = {
  interview: { good: ["⭐", "💡", "🤝", "🎯"], bad: ["💩", "😴"], badRate: 0.3, every: 950, life: 2300, motion: "popup", bg: "linear-gradient(160deg, #fdf1e3, #f3d9c0)" },
  coins: { good: ["💵", "🪙", "💰"], bad: ["🧾"], badRate: 0.25, every: 700, life: 3800, motion: "fall", bg: "linear-gradient(160deg, #d9f4ff, #9fd8ff)" },
  babies: { good: ["👶"], bad: ["🧦"], badRate: 0.2, every: 1000, life: 4200, motion: "fall", bg: "linear-gradient(160deg, #ffe9f3, #ffc2dc)" },
};
const PLAY_MS = 10000;

export default function MiniGame({ game, onDone }) {
  const cfg = GAMES[game];
  const [phase, setPhase] = useState("ready"); // ready → play → done
  const [count, setCount] = useState(3);
  const [items, setItems] = useState([]);
  const [score, setScore] = useState(0);
  const [pops, setPops] = useState([]);
  const scoreRef = useRef(0);
  const nextId = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  // 3, 2, 1, GO!
  useEffect(() => {
    if (phase !== "ready") return;
    if (count === 0) {
      setPhase("play");
      return;
    }
    sfx.tick();
    const t = setTimeout(() => setCount((c) => c - 1), 600);
    return () => clearTimeout(t);
  }, [phase, count]);

  // Spawn items while playing, then end the round
  useEffect(() => {
    if (phase !== "play") return;
    const spawn = setInterval(() => {
      const bad = Math.random() < cfg.badRate;
      const list = bad ? cfg.bad : cfg.good;
      const item = {
        id: nextId.current++,
        bad,
        emoji: list[Math.floor(Math.random() * list.length)],
        x: 8 + Math.random() * 78,
        y: cfg.motion === "popup" ? 10 + Math.random() * 65 : 0,
      };
      setItems((all) => [...all, item]);
      setTimeout(() => setItems((all) => all.filter((i) => i.id !== item.id)), cfg.life);
    }, cfg.every);
    const end = setTimeout(() => {
      clearInterval(spawn);
      setPhase("done");
      sfx.tada();
    }, PLAY_MS);
    return () => {
      clearInterval(spawn);
      clearTimeout(end);
    };
  }, [phase, cfg]);

  useEffect(() => {
    if (phase !== "done") return;
    const t = setTimeout(() => doneRef.current(scoreRef.current), 1500);
    return () => clearTimeout(t);
  }, [phase]);

  function tap(item) {
    setItems((all) => all.filter((i) => i.id !== item.id));
    scoreRef.current = Math.max(0, scoreRef.current + (item.bad ? -1 : 1));
    setScore(scoreRef.current);
    item.bad ? sfx.soft() : sfx.pop();
    const pop = { id: item.id, x: item.x, y: item.y, text: item.bad ? "-1" : "+1", bad: item.bad };
    setPops((all) => [...all, pop]);
    setTimeout(() => setPops((all) => all.filter((p) => p.id !== pop.id)), 700);
  }

  return (
    <div className={`minigame mg-${game}`} style={{ background: cfg.bg }}>
      <div className="mg-score">Score: {score}</div>
      {phase === "play" && <div className="mg-timer" style={{ animationDuration: `${PLAY_MS}ms` }} />}
      {phase === "ready" && <div className="mg-center mg-count">{count === 0 ? "GO!" : count}</div>}
      {phase === "done" && <div className="mg-center mg-final">{score >= 8 ? "AMAZING! 🔥" : score >= 4 ? "Nice! 👏" : "Not bad! 😅"}<small>{score} points</small></div>}
      {items.map((item) => (
        <button
          key={item.id}
          className={`mg-item ${cfg.motion}`}
          style={{ left: `${item.x}%`, top: cfg.motion === "popup" ? `${item.y}%` : undefined, animationDuration: `${cfg.life}ms` }}
          onPointerDown={() => tap(item)}
          aria-label={item.bad ? "bad item" : "good item"}
        >
          {item.emoji}
        </button>
      ))}
      {pops.map((p) => (
        <span key={p.id} className={`mg-pop ${p.bad ? "bad" : ""}`} style={{ left: `${p.x}%`, top: `${cfg.motion === "popup" ? p.y : 40}%` }}>{p.text}</span>
      ))}
    </div>
  );
}
