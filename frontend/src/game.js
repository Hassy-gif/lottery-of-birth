// Game rules and Stella the stork's lines. Jokes are about the stork, the odds and babies,
// never about any country or its people.

export const flag = (iso2) =>
  iso2 && /^[A-Z]{2}$/.test(iso2)
    ? String.fromCodePoint(...[...iso2].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
    : "🌍";

const pick = (list, n = 0) => list[Math.abs(n) % list.length];

// How rare is it to be born here? Like loot drops in a game.
export function rarity(pct) {
  if (pct >= 5) return { key: "common", label: "Common" };
  if (pct >= 1) return { key: "uncommon", label: "Uncommon" };
  if (pct >= 0.2) return { key: "rare", label: "Rare" };
  if (pct >= 0.05) return { key: "epic", label: "Epic" };
  return { key: "legendary", label: "Legendary" };
}

export const oneIn = (pct) => Math.max(1, Math.round(100 / pct)).toLocaleString();

export function rarityLine(r, pct) {
  const n = oneIn(pct);
  return {
    common: `Popular pick! About 1 in ${n} babies land here. You'll never be lonely. 👶👶👶`,
    uncommon: `Nice! About 1 in ${n} babies are born here.`,
    rare: `Ooh, a RARE drop! Only 1 in ${n} babies land here. ✨`,
    epic: `EPIC! 1 in ${n}! I had to check the map twice. 🗺️`,
    legendary: `LEGENDARY!! 1 in ${n}! I almost got lost delivering you. 🏆`,
  }[r.key];
}

export const INTRO_LINES = [
  "Hi, I'm Stella! I deliver about {perDay} babies a day. My wings are tired. 🪽",
  "You don't pick where you're born. I spin the globe and see where you land. Very professional. 🌍",
  "Fun fact: every single baby gets a random spot on this planet. Ready for yours?",
];

export const SPIN_LINES = [
  "Spinning the globe… 🌀",
  "Checking my delivery list… 📋",
  "Hold on to your diaper! 🍼",
  "Round and round she goes… 🌀",
  "Calculating wind speed… and snack breaks. 🥨",
];
export const WAKE_LINE = "Still flying… my server was napping. Give me a few seconds! 😴";

export function arrivalLine(sex) {
  return sex === "girl" ? "IT'S A GIRL! 🎀 Special delivery!" : "IT'S A BOY! 🧢 Special delivery!";
}

const QUIPS = {
  born: ["Package delivered. No returns! 📦", "Look at those tiny hands! 🥹"],
  electricity: {
    good: ["Lights on! Night-time snacks: unlocked. 💡", "Power on. Phone chargers everywhere. 🔌"],
    bad: ["No power at home. Lots of families live this way. You'll get creative. 🕯️", "Homework by candlelight. Very cinematic. 🎬"],
  },
  poverty: { bad: ["Money is tight. You learn to make a lot from a little. 💪", "Small pot, big family, lots of love. 🍲"] },
  school: {
    good: ["Brain points +10! 🧠", "Look at you, scholar! 🤓"],
    bad: ["Different path, same big brain. 🧠", "School ends early for many kids here. Your learning doesn't have to. 📖"],
  },
  internet: {
    good: ["You're online! First search: memes. Obviously. 😂", "Wi-Fi found! Welcome to the group chat. 📲"],
    bad: ["No internet. Your memes have to be told out loud. 🗣️", "Offline life: more football, fewer notifications. ⚽"],
  },
  graduate: {
    good: ["Caps in the air! Somebody catch mine! 🎓", "Diploma secured. Mama is crying. 😭"],
    bad: ["Learning a trade? Those hands are going places. 🔨", "Skills pay the bills! 🛠️"],
  },
  love: ["Ooooh, someone's blushing! 😳💕", "I see hearts. LOTS of hearts. 💘"],
  heartbreak: ["Ouch. Here, have some ice cream. 🍦", "It hurts now. Future you is going to be fine. ☀️"],
  single: ["Main character energy! ✨", "Passport stamps > drama. ✈️"],
  job: ["Rejection is just a warm-up. Keep knocking! 🚪", "HIRED! Time to buy a fancy coffee. ☕"],
  income: ["Payday! Don't spend it all at once. 💸", "Money, money, money! 🤑"],
  wedding: ["I'm not crying, you're crying. 💍😭", "Best day ever! Who caught the bouquet? 💐"],
  kids: ["Me again! Delivery for… you! 🍼", "Bigger family, smaller sleep schedule. 😴"],
  nokids: ["More naps, more trips, more dog cuddles. 🐶", "Just the two of you. Peaceful! 🌿"],
  career: {
    good: ["Look who's the boss now! 😎", "Promotion! Your parents brag to everyone. 📈"],
    bad: ["Plot twist! But you bounce back like a basketball. 🏀", "One door closes, another opens. 🚪"],
  },
  grandkids: ["Grandparent mode: snacks for everyone! 🍪", "The house is LOUD again. Perfect. 🥰"],
  old: {
    good: ["You built something that lasts. Legend! 🏆", "Rocking chair, sunset, a lifetime of wins. 🌅"],
    neutral: ["Not rich, but so full of love. That counts too. 💛", "A simple life, lived fully. 🌅"],
  },
  future: ["And the best chapters? Those are yours to write. ✍️"],
  firstword: ["Did you hear that?! Record it, somebody! 🎥", "A future speech-maker, I can tell. 🗣️"],
  bestfriend: ["Every hero needs a sidekick. 🤝", "Secret handshake: unlocked. 🙌"],
  birthday: ["Make a wish! (Not out loud!) 🎂", "Another year, another cake. Best tradition. 🎈"],
  hobby: {
    good: ["Look at that talent! ✨", "Practice pays off! 🔥"],
    neutral: ["Not the win, but still proud. 💛"],
    bad: ["Champions lose sometimes too. Try again! 💪", "Oops! Next time. 😅"],
  },
  exam: {
    good: ["A+! Your brain deserves a snack. 🧠🍪", "Nailed it! 💯"],
    bad: ["Oof. That's what retakes are for. 😬", "Note to self: open the book BEFORE the exam. 📖"],
  },
  abroad: {
    neutral: ["New country, who dis? ✈️", "Don't forget to call your mom! 📞"],
    good: ["Bon voyage! Bring me a souvenir! 🧳"],
  },
  house: {
    good: ["Home sweet home! 🏠", "Where's the housewarming party? 🎉"],
    neutral: ["Renting = no leaky roof problems. Smart! 🏢"],
    bad: ["House hunting is a sport. You'll win eventually. 🏡"],
  },
  charity: ["You're making the world better. I'm proud of you. 💛"],
  retire: ["No more alarms! Just sunsets and naps. 🏖️"],
  moment: ["Living your best life! 😎"],
  surprise: {
    good: ["Plot twist! A good one! 🎉", "Didn't see THAT coming! 😂", "Life said: here, have a treat. 🍬"],
    bad: ["Oof. Life happens. 😬", "Well… that's a story for later! 🙃", "Shake it off. Literally. 🕺"],
  },
};

export function quip(event, n) {
  const q = QUIPS[event.type];
  if (!q) return "";
  if (Array.isArray(q)) {
    if (event.type === "job") return event.data?.rejections ? q[0] : q[1];
    return pick(q, n);
  }
  const list = event.good === false ? q.bad : event.good === true ? q.good : q.neutral || q.good;
  return list ? pick(list, n) : "";
}

// Cartoon looks for you, your partner and the kids. Picked from the life's seed (so a shared
// life always looks the same), with skin tones and hair that are common in your region.
// Every region gets a mix, because people everywhere look different from each other.
const SKINS = ["#f7d7c4", "#eec1a0", "#d9a07a", "#b97a52", "#8d5534", "#5e3722"];
const SKIN_WEIGHTS = {
  "Sub-Saharan Africa": [0, 0, 1, 2, 5, 6],
  "South Asia": [0, 1, 3, 5, 2, 0],
  "East Asia & Pacific": [2, 5, 3, 1, 0, 0],
  "Europe & Central Asia": [5, 4, 2, 1, 0, 0],
  "Middle East": [1, 4, 4, 2, 0, 0],
  "Latin America & Caribbean": [1, 3, 4, 3, 2, 1],
  "North America": [3, 3, 2, 2, 2, 1],
};
const HAIR_COLORS = {
  "Europe & Central Asia": ["#2b1b12", "#4a2c17", "#8a5a2b", "#c58c3a", "#d9b25f", "#1d1d1d"],
  "North America": ["#2b1b12", "#4a2c17", "#8a5a2b", "#c58c3a", "#1d1d1d"],
  default: ["#1d1d1d", "#1d1d1d", "#2b1b12", "#3b2416"],
};
const STYLES = {
  "Sub-Saharan Africa": { girl: ["braids", "afro", "bun", "curly", "braids"], boy: ["afro", "short", "curly", "short"] },
  "Latin America & Caribbean": { girl: ["long", "curly", "bun", "long"], boy: ["short", "curly", "short"] },
  "North America": { girl: ["long", "braids", "curly", "bun", "afro"], boy: ["short", "curly", "afro", "short"] },
  default: { girl: ["long", "bun", "long", "curly"], boy: ["short", "short", "curly"] },
};
const SHIRTS = ["#ff6b9a", "#5b8cff", "#8be36b", "#ffd23f", "#b46bff", "#ff9f43", "#4fd1c5", "#e63946"];
const PANTS = ["#2b2d42", "#3a63c9", "#6d4c41", "#4a4e69", "#2f6f5e"];

const regionKey = (table, region = "") => Object.keys(table).find((k) => region.startsWith(k)) || "default";

export function makeLooks(seed = "", sex = "girl", region = "") {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h >>> 0) % 10000) / 10000;
  };
  const any = (list) => list[Math.floor(rand() * list.length)];
  const weights = SKIN_WEIGHTS[regionKey(SKIN_WEIGHTS, region)] || [1, 1, 1, 1, 1, 1];
  const skin = () => {
    let x = rand() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < SKINS.length; i++) if ((x -= weights[i]) < 0) return SKINS[i];
    return SKINS[2];
  };
  const hairs = HAIR_COLORS[regionKey(HAIR_COLORS, region)] || HAIR_COLORS.default;
  const styles = STYLES[regionKey(STYLES, region)] || STYLES.default;
  const look = (who) => ({
    skin: skin(),
    hair: any(hairs),
    hairStyle: any(styles[who]),
    shirt: any(SHIRTS),
    pants: any(PANTS),
    dress: who === "girl" && rand() < 0.45,
  });
  const you = look(sex);
  const partnerGender = rand() < 0.5 ? "girl" : "boy";
  const partner = { ...look(partnerGender), gender: partnerGender };
  if (partner.shirt === you.shirt) partner.shirt = SHIRTS[(SHIRTS.indexOf(you.shirt) + 3) % SHIRTS.length];
  // Kids get a parent's skin tone; looks 6 and 7 are used for your own parents.
  const kidLooks = [...Array(8)].map((_, i) => {
    const k = look(rand() < 0.5 ? "girl" : "boy");
    if (i < 6) k.skin = rand() < 0.5 ? you.skin : partner.skin;
    else k.skin = you.skin;
    return k;
  });
  return { you, partner, kidLooks };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// "Luck score": how good are the odds you were dealt? 0 = hardest, 100 = easiest.
export function luckScore(s) {
  const parts = [];
  for (const k of ["electricity", "internet", "primary_completion", "secondary_completion"]) {
    if (s[k] != null) parts.push(clamp(s[k], 0, 100) / 100);
  }
  if (s.extreme_poverty != null) parts.push(1 - clamp(s.extreme_poverty, 0, 100) / 100);
  if (s.gdp_per_capita) parts.push(clamp((Math.log10(s.gdp_per_capita) - 3) / 2, 0, 1)); // $1k → 0, $100k → 1
  if (s.life_expectancy) parts.push(clamp((s.life_expectancy - 50) / 35, 0, 1));
  if (!parts.length) return 50;
  return Math.round((100 * parts.reduce((a, b) => a + b, 0)) / parts.length);
}

export function luckLabel(score) {
  if (score >= 80) return { label: "Jackpot 🎰", note: "You were dealt a very strong hand." };
  if (score >= 60) return { label: "Lucky draw 🍀", note: "Pretty good odds to start with." };
  if (score >= 40) return { label: "Mixed hand 🃏", note: "Some doors open, some you'll have to push." };
  return { label: "Hard mode 🔥", note: "Same talent, much harder odds. That's the lottery of birth." };
}

// Compare bars: [label, key, format, higherIsBetter]
const pct = (v) => `${Math.min(v, 100).toFixed(0)}%`;
export const COMPARE = [
  ["Have electricity", "electricity", pct],
  ["Use the internet", "internet", pct],
  ["Finish primary school", "primary_completion", pct],
  ["Finish secondary school", "secondary_completion", pct],
  ["Average income", "gdp_per_capita", (v) => `$${Math.round(v).toLocaleString()}`],
  ["Average lifespan", "life_expectancy", (v) => `${v.toFixed(0)} yrs`],
];

// Passport: every country you've been born in, saved in this browser.
const KEY = "lob-passport";
export function loadPassport() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}
export function stampPassport(country) {
  const list = loadPassport();
  if (!list.some((c) => c.code === country.code)) list.push({ code: country.code, iso2: country.iso2, name: country.name });
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* private mode: passport just won't persist */
  }
  return list;
}
