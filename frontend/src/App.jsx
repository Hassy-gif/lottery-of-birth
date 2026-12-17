import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import Globe from "./Globe.jsx";
import Stork from "./Stork.jsx";
import Scene, { sceneDuration } from "./Scenes.jsx";
import MiniGame from "./MiniGame.jsx";
import { lifeScript, lifeScore } from "./engine.js";
import { confetti, isMuted, playRegionMusic, playSong, resumeSong, setCountryVoice, toggleSong, unlockAudio, setMuted, sfx, speak, speakAs, speakWithGreeting, startMusic, stopSong } from "./effects.js";
import { continentFor, languagesFor } from "./languages.js";
import {
  COMPARE, INTRO_LINES, SPIN_LINES, WAKE_LINE, arrivalLine, flag, loadPassport, luckLabel, luckScore, makeLooks,
  oneIn, quip, rarity, rarityLine, stampPassport,
} from "./game.js";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// Every API call gets its own ID, sent to the backend and logged on both sides,
// so one failed request can be found in the browser console and in Render's logs.
async function apiFetch(url) {
  const requestId = crypto.randomUUID();
  const start = performance.now();
  try {
    const res = await fetch(url, { headers: { "X-Request-ID": requestId } });
    const ms = Math.round(performance.now() - start);
    if (!res.ok) console.error("API error", { requestId, url, status: res.status, ms });
    return { res, requestId };
  } catch (err) {
    // The request never got a response: network down, server asleep, or CORS blocked.
    const ms = Math.round(performance.now() - start);
    console.error("API unreachable", { requestId, url, ms, error: String(err) });
    err.requestId = requestId;
    throw err;
  }
}

// A different message for each kind of failure, plus a short ID to look up.
function describeError(status, requestId) {
  const ref = ` (Error ID: ${requestId.slice(0, 8)})`;
  if (status === undefined) return `Couldn't reach the server. Try again in a moment.${ref}`;
  if (status === 400) return `That life link isn't valid.${ref}`;
  if (status === 404) return `We couldn't find that page on the server.${ref}`;
  return `The server ran into a problem.${ref}`;
}

const hash = (str = "") => [...str].reduce((a, c) => a + c.charCodeAt(0), 0);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const STAT_INFO = [
  ["money", "💰", "Money"],
  ["happy", "😊", "Happy"],
  ["health", "❤️", "Health"],
  ["smarts", "🧠", "Smarts"],
];

export default function App() {
  const [stage, setStage] = useState("intro"); // intro → rolling → reveal → play → summary
  const [life, setLife] = useState(null);
  const [beat, setBeat] = useState(null); // what's on screen now: a scene, a choice or a mini-game
  const [beatNo, setBeatNo] = useState(0);
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [passport, setPassport] = useState(loadPassport);
  const [tick, setTick] = useState(0); // drives rotating stork lines
  const [playing, setPlaying] = useState(true);
  const [rollStart, setRollStart] = useState(0);
  const [greeting, setGreeting] = useState("");
  const [langs, setLangs] = useState([]); // languages spoken where you're born, most spoken first
  const [langIdx, setLangIdx] = useState(0);
  const [nowPlaying, setNowPlaying] = useState(null); // the country's song, if Deezer had one
  const [sayLine, setSayLine] = useState(null); // what your crush or the interviewer is saying
  const [shared] = useState(() => {
    const q = new URLSearchParams(window.location.search);
    return q.get("life") && q.has("score") ? { seed: q.get("life"), score: Number(q.get("score")) || null } : null;
  });
  const [size] = useState(() => Math.min(window.innerWidth - 24, 380));
  const lastTick = useRef(0);
  const gen = useRef(null);
  const unlocked = useRef([]);

  useEffect(() => {
    apiFetch(`${API}/api/stats`)
      .then(({ res }) => (res.ok ? res.json() : null))
      .then((data) => data && setStats(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2600);
    return () => clearInterval(id);
  }, []);

  const looks = useMemo(() => (life ? makeLooks(life.seed, life.sex, life.country.region) : null), [life]);

  // Move the life forward. `input` is the choice index or mini-game score, if any.
  function advance(input) {
    const { value, done } = gen.current.next(input);
    if (done) {
      setResult(value);
      setStage("summary");
      sfx.tada();
      confetti(lifeScore(value.stats) >= 70 ? 220 : 120);
      return;
    }
    setBeat(value);
    setBeatNo((n) => n + 1);
    if (value.kind === "scene") {
      if (value.event.good) unlocked.current.push(value.event);
      value.event.good === false ? sfx.soft() : sfx.pop();
    } else {
      sfx.click();
    }
  }

  // Your crush and the interviewer say their lines out loud at the right moment of the scene.
  useEffect(() => {
    setSayLine(null);
    const lines = stage === "play" && beat?.kind === "scene" ? beat.event.data?.say : null;
    if (!lines || !looks) return;
    const timers = lines.map((l) =>
      setTimeout(() => {
        setSayLine(l);
        speakAs(l.text, { gender: looks.partner.gender, role: l.who });
      }, l.at)
    );
    return () => timers.forEach(clearTimeout);
  }, [beat, beatNo, stage]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scenes play by themselves; choices and mini-games wait for you.
  useEffect(() => {
    if (stage !== "play" || !playing || beat?.kind !== "scene") return;
    const t = setTimeout(() => advance(), sceneDuration(beat.event));
    return () => clearTimeout(t);
  }, [stage, playing, beat, beatNo]); // eslint-disable-line react-hooks/exhaustive-deps

  async function load(url) {
    stopSong();
    unlockAudio(); // done during the tap, so the country's song can start by itself later
    sfx.whoosh();
    setNowPlaying(null);
    startMusic("pop");
    setError("");
    setLife(null);
    setBeat(null);
    setResult(null);
    setCopied(false);
    setPlaying(true);
    unlocked.current = [];
    setStage("rolling");
    setRollStart(Date.now());
    try {
      const [{ res, requestId }] = await Promise.all([apiFetch(url), wait(1400)]); // always spin a little
      if (!res.ok) {
        setError(describeError(res.status, requestId));
        setStage("intro");
        return;
      }
      const data = await res.json();
      window.history.replaceState(null, "", window.location.pathname); // a refresh starts a fresh life
      setLife(data); // the globe now flies to the country and calls onArrive
    } catch (err) {
      setError(describeError(undefined, err.requestId || "unknown0"));
      setStage("intro");
    }
  }

  function onArrive() {
    const r = rarity(life.birth_chance_percent);
    sfx.tada();
    confetti(r.key === "legendary" || r.key === "epic" ? 260 : 140);
    setPassport(stampPassport(life.country));
    const spoken = languagesFor(life.country, life.sex);
    setLangs(spoken);
    setLangIdx(0);
    setGreeting(setCountryVoice(life.country, spoken[0])); // Stella's accent + hello in the most spoken language
    playCountrySong(life.country);
    setTimeout(() => setStage("reveal"), 500);
  }

  // A popular song from the country (Deezer preview). If a link fails, ask once more for a fresh one;
  // if that fails too, play our own tune for the region so there's never silence.
  async function playCountrySong(country, retry = true) {
    const fallback = () => {
      stopSong();
      setNowPlaying(null);
      playRegionMusic(country.region);
    };
    try {
      const { res } = await apiFetch(`${API}/api/song/${country.iso2}`);
      if (!res.ok) throw new Error("no song");
      const track = await res.json();
      setNowPlaying(track);
      playSong(track, {
        onBlocked: () => setNowPlaying({ ...track, blocked: true }),
        onError: () => (retry ? playCountrySong(country, false) : fallback()),
      });
    } catch {
      fallback();
    }
  }

  function tapToPlay() {
    resumeSong().then(() => setNowPlaying((t) => (t ? { ...t, blocked: false, paused: false } : t))).catch(() => {});
  }

  function pauseOrPlay() {
    const playing = toggleSong();
    setNowPlaying((t) => (t ? { ...t, paused: !playing } : t));
  }

  function pickLanguage(i) {
    setLangIdx(i);
    setGreeting(setCountryVoice(life.country, langs[i]));
    sfx.click();
  }

  function onTick() {
    const now = performance.now();
    if (now - lastTick.current > 40) {
      lastTick.current = now;
      sfx.tick();
    }
  }

  function startLife() {
    gen.current = lifeScript(life);
    setStage("play");
    advance();
  }

  async function share() {
    const score = result ? lifeScore(result.stats) : "";
    const url = `${window.location.origin}${window.location.pathname}?life=${life.seed}&score=${score}`;
    const text = `I was born in ${life.country.name} and got a life score of ${score}. Same luck, your choices: can you beat me?`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "The Lottery of Birth", text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setCopied(true);
      }
    } catch {
      /* share sheet closed */
    }
  }

  function toggleMute() {
    setMuted(!muted);
    setMutedState(!muted);
  }

  const roll = () => load(`${API}/api/born`);
  const totalCountries = stats?.countries || 196;
  const r = life ? rarity(life.birth_chance_percent) : null;

  // What Stella says right now
  const line = useMemo(() => {
    if (stage === "intro") {
      if (shared) return `Ready to be born? A friend also challenged you to beat their score${shared.score ? ` of ${shared.score}` : ""} in their life. 😏`;
      const perDay = stats ? Math.round(stats.births_per_year / 365).toLocaleString() : "365,000";
      return INTRO_LINES[Math.floor(tick / 2) % INTRO_LINES.length].replace("{perDay}", perDay);
    }
    if (stage === "rolling") {
      if (life) return "Found a spot for you… 👀";
      if (Date.now() - rollStart > 8000) return WAKE_LINE;
      return SPIN_LINES[tick % SPIN_LINES.length];
    }
    if (stage === "reveal") return `${greeting ? `${greeting} ` : ""}${rarityLine(r, life.birth_chance_percent)}`;
    if (stage === "play" && beat) {
      if (beat.kind === "choice") return `${beat.prompt} Your call! 🤔`;
      if (beat.kind === "minigame") return `${beat.title} ${beat.hint}`;
      return quip(beat.event, hash(life.seed) + beatNo) || beat.event.title;
    }
    if (stage === "summary") return "What a life! Want to see where you land next time? 🌍";
    return "";
  }, [stage, tick, life, beat, beatNo, stats, shared, rollStart, r, greeting]);

  // Stella reads her lines out loud (except the rotating intro lines, which change too often)
  useEffect(() => {
    if (stage === "reveal") speakWithGreeting(rarityLine(r, life.birth_chance_percent));
    else if (stage === "play" && beat?.kind === "scene" && beat.event.data?.say) return; // a character talks instead
    else if (stage !== "intro" && stage !== "rolling") speak(line);
  }, [line, stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const globeMode = stage === "intro" ? "idle" : stage === "rolling" && !life ? "spin" : "seek";
  const age = beat?.kind === "scene" ? beat.event.age : beat?.age;
  const shownStats = stage === "summary" ? result?.stats : beat?.kind === "scene" ? beat.event.stats : beat?.stats;

  return (
    <div className="app">
      <div className="stars" aria-hidden="true" />
      <header className="topbar">
        <div className="logo">🌍 Lottery of Birth</div>
        <div className="topbar-right">
          <span className="chip" title="Countries you've been born in">🛂 {passport.length}/{totalCountries}</span>
          <button className="icon-btn" onClick={toggleMute} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
            {muted ? "🔇" : "🔊"}
          </button>
        </div>
      </header>

      <main>
        <div className={`globe-wrap ${stage === "play" ? "hidden" : stage === "reveal" || stage === "summary" ? "small" : ""}`} style={{ "--size": `${size}px` }}>
          <Globe mode={globeMode} target={life?.country} onArrive={onArrive} onTick={onTick} size={size} />
        </div>

        {nowPlaying && stage !== "intro" && stage !== "rolling" && <NowPlaying track={nowPlaying} country={life?.country} onPlay={tapToPlay} onToggle={pauseOrPlay} />}

        {stage === "play" && shownStats && <StatsBar stats={shownStats} fx={beat?.kind === "scene" ? beat.event.fx : null} beatNo={beatNo} />}

        <Stork line={line} mood={stage === "rolling" ? "fly" : stage === "reveal" ? "happy" : "idle"} carrying={stage === "rolling"} />

        {stage === "intro" && (
          <section className="panel intro">
            <h1>The Lottery of Birth</h1>
            <p>
              About <b>{stats ? stats.births_per_year.toLocaleString() : "134 million"}</b> babies are born every year.
              None of them choose where. Spin the globe, then live your whole life: make choices, play mini-games, and see how far you get.
            </p>
            <button className="big-btn" onClick={roll}>🌍 Be born</button>
            {shared && (
              <button className="big-btn secondary small-btn" onClick={() => load(`${API}/api/life/${encodeURIComponent(shared.seed)}`)}>
                ⚔️ Or play your friend's life
              </button>
            )}
            <p className="fine">Real data from the World Bank for {totalCountries} countries.</p>
            {error && <p className="error">{error}</p>}
          </section>
        )}

        {stage === "rolling" && (
          <section className="panel rolling">
            <p className="rolling-text">{life ? "Landing…" : "Spinning the globe…"}</p>
          </section>
        )}

        {stage === "reveal" && life && (
          <section className="panel reveal">
            <div className={`rarity rarity-${r.key}`}>★ {r.label} birth · 1 in {oneIn(life.birth_chance_percent)}</div>
            <div className="scene-wrap"><Scene event={{ type: "born", title: "You are born" }} ctx={looks} /></div>
            <h2 className="its-a">{arrivalLine(life.sex)}</h2>
            <p className="welcome">
              Welcome to <b>{life.country.name}</b> {flag(life.country.iso2)}
            </p>
            <p className="place">🌍 {continentFor(life.country)} · {life.country.region}</p>
            {langs.length > 0 && (
              <label className="lang-pick">
                🗣️ Stella speaks
                {langs.length > 1 ? (
                  <select value={langIdx} onChange={(e) => pickLanguage(Number(e.target.value))}>
                    {langs.map((l, i) => <option key={l.name} value={i}>{l.name}{i === 0 ? " (most spoken)" : ""}</option>)}
                  </select>
                ) : (
                  <b>{langs[0].name}</b>
                )}
              </label>
            )}
            <button className="big-btn" onClick={startLife}>🎬 Start your life</button>
          </section>
        )}

        {stage === "play" && beat && (
          <section className="panel story">
            <div className="movie-top">
              <span className="movie-flag">{flag(life.country.iso2)} {life.country.name}</span>
              {age != null && <span className="age-chip">Age {age}</span>}
            </div>

            {beat.kind === "scene" && (
              <>
                <button key={beatNo} className="scene-wrap scene-btn" onClick={() => advance()} aria-label="Next scene">
                  <Scene event={beat.event} ctx={looks} />
                  <div className="scene-title">{beat.event.icon} {beat.event.title}</div>
                  {sayLine && (
                    <div key={sayLine.text} className={`say-bubble say-${sayLine.who}`}>
                      <small>{sayLine.who === "boss" ? "Interviewer" : beat.event.type === "wedding" ? "Your partner" : "Your crush"}</small>
                      “{sayLine.text}”
                    </div>
                  )}
                </button>
                <div className="timebar">
                  <div key={beatNo} className="timebar-fill"
                    style={{ animationDuration: `${sceneDuration(beat.event)}ms`, animationPlayState: playing ? "running" : "paused" }} />
                </div>
                <p className={`caption ${beat.event.good === true ? "good" : beat.event.good === false ? "tough" : ""}`}>{beat.event.text}</p>
                <div className="controls">
                  <button className="ctrl" onClick={() => setPlaying(!playing)}>{playing ? "⏸ Pause" : "▶ Play"}</button>
                  <button className="ctrl" onClick={() => advance()}>⏭ Next</button>
                </div>
              </>
            )}

            {beat.kind === "choice" && (
              <>
                <div key={beatNo} className="scene-wrap">
                  <Scene event={{ type: "choice", title: beat.prompt, age: beat.age, options: beat.options }} ctx={looks} />
                  <div className="scene-title">🤔 Your choice</div>
                </div>
                <div className="choices">
                  {beat.options.map((o, i) => (
                    <button key={o.label} className="choice-btn" onClick={() => advance(i)}>
                      <span className="choice-emoji">{o.emoji}</span>
                      <b>{o.label}</b>
                      <small>{o.hint}</small>
                    </button>
                  ))}
                </div>
              </>
            )}

            {beat.kind === "minigame" && (
              <>
                <div key={beatNo} className="scene-wrap">
                  <MiniGame game={beat.game} onDone={(score) => advance(score)} />
                  <div className="scene-title">🎮 {beat.title}</div>
                </div>
              </>
            )}

            {unlocked.current.length > 0 && (
              <div className="unlocked">Unlocked: {unlocked.current.map((e, i) => <span key={i}>{e.icon}</span>)}</div>
            )}
          </section>
        )}

        {stage === "summary" && life && result && (
          <Summary
            life={life}
            result={result}
            unlocked={unlocked.current}
            passport={passport}
            total={totalCountries}
            challengeScore={shared?.seed === life.seed ? shared.score : null}
            onRoll={roll}
            onShare={share}
            copied={copied}
          />
        )}
      </main>
    </div>
  );
}

// The country's song, with credit and a link back to Deezer.
function NowPlaying({ track, country, onPlay, onToggle }) {
  return (
    <div className="now-playing">
      {track.cover && <img src={track.cover} alt="" />}
      {track.blocked ? (
        <button className="np-play" onClick={onPlay}>▶ Play song</button>
      ) : (
        <>
          {!track.paused && <span className="np-eq" aria-hidden="true"><i /><i /><i /></span>}
          <button className="np-toggle" onClick={onToggle} aria-label={track.paused ? "Play song" : "Pause song"}>
            {track.paused ? "▶" : "⏸"}
          </button>
        </>
      )}
      <span className="np-text">
        <span className="np-title"><b>{track.title}</b> · {track.artist}</span>
        <small>
          {track.kind === "chart" ? `Top song in ${country?.name} right now` : track.kind === "region" ? `A hit from nearby (Deezer has no songs from ${country?.name} yet)` : `A hit from ${country?.name}`} ·{" "}
          <a href={track.link} target="_blank" rel="noreferrer">preview via Deezer</a>
        </small>
      </span>
    </div>
  );
}

// The four life stats, with little "+10" / "-5" pop-ups when they change.
function StatsBar({ stats, fx, beatNo }) {
  return (
    <div className="statsbar">
      {STAT_INFO.map(([key, icon, label]) => (
        <div key={key} className="stat" title={label}>
          <span className="stat-icon">{icon}</span>
          <div className="stat-track"><div className={`stat-fill stat-${key}`} style={{ width: `${stats[key]}%` }} /></div>
          {fx?.[key] ? (
            <span key={`${beatNo}-${key}`} className={`stat-pop ${fx[key] > 0 ? "up" : "down"}`}>{fx[key] > 0 ? `+${fx[key]}` : fx[key]}</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function Summary({ life, result, unlocked, passport, total, challengeScore, onRoll, onShare, copied }) {
  const luck = luckScore(life.stats);
  const label = luckLabel(luck);
  const score = lifeScore(result.stats);
  const f = result.facts;
  const [shown, setShown] = useState(0);

  // Count the life score up from 0, like a game results screen.
  useEffect(() => {
    let v = 0;
    const id = setInterval(() => {
      v = Math.min(score, v + 2);
      setShown(v);
      if (v >= score) clearInterval(id);
    }, 20);
    return () => clearInterval(id);
  }, [score]);

  const verdict = score - luck >= 10 ? "You beat the odds! 🚀" : score - luck <= -10 ? "Life got tough, but you lived it. 💪" : "You played the hand you were dealt. 🃏";
  const rows = COMPARE.filter(([, key]) => life.stats[key] != null && life.compare?.stats[key] != null);

  return (
    <section className="panel summary">
      <h2>🏆 Your Life Report Card</h2>
      <p className="fine">
        {flag(life.country.iso2)} {life.country.name} · {life.sex} · lived to {f.oldAge}
      </p>

      <div className="scores">
        <div className="score-box">
          <small>Birth luck</small>
          <b>{luck}</b>
          <span>{label.label}</span>
        </div>
        <div className="score-arrow">➜</div>
        <div className="score-box main">
          <small>Your life score</small>
          <b>{shown}</b>
          <span>{result.facts.rich ? "🏡 Legacy" : "🌅 Simple life"}</span>
        </div>
      </div>
      <p className="verdict">{verdict}</p>
      {challengeScore != null && (
        <p className="challenge">{score > challengeScore ? `🥇 You beat your friend's ${challengeScore}!` : score === challengeScore ? `🤝 Tie with your friend: ${challengeScore}!` : `Your friend got ${challengeScore}. Rematch? 😤`}</p>
      )}

      <div className="final-stats">
        {STAT_INFO.map(([key, icon, name]) => (
          <div key={key} className="final-stat">
            <span>{icon} {name}</span>
            <div className="stat-track big"><div className={`stat-fill stat-${key}`} style={{ width: `${result.stats[key]}%` }} /></div>
            <b>{result.stats[key]}</b>
          </div>
        ))}
      </div>

      <div className="life-stats">
        {f.job && <div><b>{{ tech: "💻", medicine: "🩺", business: "📈", arts: "🎨" }[f.career] || "💼"}</b><small>{f.job}{f.abroad ? " (abroad)" : ""}</small></div>}
        {f.salary != null && <div><b>${f.salary.toLocaleString()}</b><small>first salary</small></div>}
        <div><b>{f.rejections}</b><small>job rejections</small></div>
        <div><b>{f.married ? "💍" : "✈️"}</b><small>{f.married ? "married" : "solo"}</small></div>
        <div><b>{f.kids}</b><small>kids</small></div>
        <div><b>{f.grandkids}</b><small>grandkids</small></div>
      </div>

      {f.choices.length > 0 && (
        <div className="badges">
          <h4>Your choices</h4>
          <div className="choice-list">{f.choices.map((c, i) => <span key={i}>{c}</span>)}</div>
        </div>
      )}

      {unlocked.length > 0 && (
        <div className="badges">
          <h4>Unlocked</h4>
          <div className="badge-row">
            {unlocked.map((e, i) => (
              <span key={i} className="badge" title={e.title}>
                {e.icon}
                <small>{e.title}</small>
              </span>
            ))}
          </div>
        </div>
      )}

      {life.compare && rows.length > 0 && (
        <div className="compare">
          <h4>
            {life.country.name} <span className="vs">vs</span> {life.compare.name}
          </h4>
          {rows.map(([name, key, fmt]) => {
            const a = life.stats[key];
            const b = life.compare.stats[key];
            const max = key === "gdp_per_capita" ? Math.max(a, b) : key === "life_expectancy" ? 90 : 100;
            return (
              <div key={key} className="bar-row">
                <div className="bar-label">{name}</div>
                <div className="bar"><div className="fill you" style={{ width: `${Math.min(a / max, 1) * 100}%` }} /><span>{fmt(a)}</span></div>
                <div className="bar"><div className="fill them" style={{ width: `${Math.min(b / max, 1) * 100}%` }} /><span>{fmt(b)}</span></div>
              </div>
            );
          })}
          <div className="legend"><span className="key you" /> {life.country.name} <span className="key them" /> {life.compare.name}</div>
        </div>
      )}

      <div className="passport">
        <h4>🛂 Your passport: {passport.length}/{total} countries</h4>
        <div className="flags">{passport.map((c) => <span key={c.code} title={c.name}>{flag(c.iso2)}</span>)}</div>
      </div>

      <div className="actions">
        <button className="big-btn" onClick={onRoll}>🌍 Be born again</button>
        <button className="big-btn secondary" onClick={onShare}>{copied ? "✅ Copied!" : "⚔️ Challenge a friend"}</button>
      </div>
      <p className="fine source">
        Data: World Bank. Where you're born, school, internet, jobs, kids and lifespan use your country's real numbers.
        Love, surprises and mini-games are just for fun. It's a simplified game, not a prediction about any real person.
      </p>
    </section>
  );
}
