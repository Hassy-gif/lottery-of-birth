// The life game. The backend picks WHERE you're born (weighted by real births) and sends that
// country's real World Bank numbers. This script plays your life chapter by chapter:
// your country's odds + your choices + mini-game scores + plenty of randomness decide what happens.
//
// It's a generator function: it "yields" one beat at a time to the app:
//   { kind: "scene", event }                         → a cartoon scene plays
//   { kind: "choice", prompt, options }              → app waits; next(index) continues
//   { kind: "minigame", game, title, hint }          → app waits; next(score) continues
// Rolls that depend on your country use the life's seed (so a friend's challenge has the same luck).
// Surprises, which questions you're asked and the wording use fresh randomness, so every replay feels new.

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

function hashString(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

// A tiny seeded random number generator (mulberry32).
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function poisson(rand, mean) {
  const limit = Math.exp(-mean);
  let k = 0;
  let p = 1;
  for (;;) {
    p *= rand();
    if (p <= limit) return k;
    k += 1;
  }
}

const any = (list) => list[Math.floor(Math.random() * list.length)];
const chance = (p) => Math.random() < p;

// ---------- Surprise events (each life draws different ones) ----------
const SURPRISES = {
  child: [
    { icon: "🐐", title: "A goat ate your homework", text: "Your teacher does NOT believe you. (It's true!)", fx: { happy: 5, smarts: -2 } },
    { icon: "🐶", title: "You adopt a puppy", text: "Best. Day. Ever. You name it Captain Fluffles.", fx: { happy: 12 } },
    { icon: "🌳", title: "Tree-climbing accident", text: "You fall out of a mango tree and break your arm. Cool cast though!", fx: { health: -8, happy: -2 } },
    { icon: "🏆", title: "Spelling bee champion", text: "You spell 'necessary' right. The crowd goes wild.", fx: { smarts: 8, happy: 5 } },
    { icon: "🦷", title: "Your first tooth falls out", text: "You hide it under your pillow and wait for magic money.", fx: { happy: 4, money: 1 } },
    { icon: "🌧️", title: "Rain day!", text: "School is cancelled because of a huge storm. You dance in the puddles.", fx: { happy: 8, health: -2 } },
    { icon: "🍬", title: "The candy heist", text: "You and your cousin raid the snack jar. You get caught. Worth it.", fx: { happy: 6, health: -2 } },
    { icon: "🎭", title: "School play star", text: "You play a tree in the school play. The best tree anyone has ever seen.", fx: { happy: 7, smarts: 2 } },
    { icon: "🤒", title: "Chicken pox", text: "Itchy for two weeks, but you get to watch cartoons all day.", fx: { health: -6, happy: 2 } },
    { icon: "🚲", title: "First bike ride", text: "No training wheels! You fall twice, then you FLY.", fx: { happy: 9, health: 3 } },
  ],
  teen: [
    { icon: "📹", title: "You go viral!", text: "Your dance video gets 2 million views. Your mom is very confused.", fx: { happy: 10, money: 3 } },
    { icon: "🚽", title: "Phone down the toilet", text: "Splash. Gone. You're offline for a week.", fx: { happy: -6, money: -3 } },
    { icon: "🎸", title: "You start a band", text: "You only know three chords. You play them LOUD.", fx: { happy: 8 } },
    { icon: "🤢", title: "Street food betrayal", text: "That suspicious snack was a mistake. A big one.", fx: { health: -5, happy: -3 } },
    { icon: "🧑‍🏫", title: "A teacher believes in you", text: "One great teacher changes everything.", fx: { smarts: 10, happy: 4 } },
    { icon: "😳", title: "Embarrassing moment", text: "You wave back at someone who was waving at the person behind you.", fx: { happy: -4 } },
    { icon: "🏅", title: "Sports day hero", text: "You win the relay race for your class. Legend status.", fx: { happy: 9, health: 5 } },
    { icon: "💇", title: "Bad haircut", text: "You ask for 'a little trim'. You leave looking like a mushroom.", fx: { happy: -5 } },
    { icon: "🧪", title: "Science fair winner", text: "Your volcano erupts perfectly (and a little on the judges).", fx: { smarts: 9, happy: 5 } },
    { icon: "🛵", title: "First summer job", text: "You sell cold drinks all summer and save every coin.", fx: { money: 6, smarts: 2 } },
  ],
  adult: [
    { icon: "🎟️", title: "Lucky ticket!", text: "You win a small lottery prize. Snacks for everyone!", fx: { money: 12, happy: 5 } },
    { icon: "🚗", title: "Car trouble", text: "Your car breaks down on the highway. In the rain. Of course.", fx: { money: -8, happy: -3 } },
    { icon: "🏃", title: "Marathon finisher", text: "42 km later, you can't feel your legs. Worth it.", fx: { health: 10, happy: 5 } },
    { icon: "🍕", title: "Pizza era", text: "You discover late-night pizza. Your belly discovers it too.", fx: { health: -6, happy: 6 } },
    { icon: "🐓", title: "Rooster neighbor", text: "Your neighbor's rooster starts at 4 a.m. Every. Single. Day.", fx: { happy: -4, health: -2 } },
    { icon: "🎤", title: "Karaoke legend", text: "You sing one song and the whole restaurant joins in.", fx: { happy: 8 } },
    { icon: "📱", title: "Scam text", text: "'You won a free car!' You almost click... then you remember your cybersecurity lessons.", fx: { smarts: 5 } },
    { icon: "🏠", title: "Flooded kitchen", text: "A pipe bursts at 2 a.m. You become a plumber overnight.", fx: { money: -7, smarts: 3 } },
    { icon: "🎓", title: "Night classes", text: "You take evening classes after work. Tired, but smarter.", fx: { smarts: 9, happy: -2 } },
    { icon: "🐱", title: "A cat adopts you", text: "A stray cat moves in and refuses to leave. It's your cat now.", fx: { happy: 8 } },
  ],
  older: [
    { icon: "👓", title: "Where are my glasses?", text: "On your head. They were on your head the whole time.", fx: { happy: 3 } },
    { icon: "💃", title: "Dance class", text: "You sign up for salsa. You're surprisingly good.", fx: { health: 6, happy: 8 } },
    { icon: "📸", title: "Old photos", text: "You find a box of photos from your childhood and laugh for hours.", fx: { happy: 9 } },
    { icon: "🩺", title: "Health scare", text: "A check-up finds something early. You change your diet and get better.", fx: { health: -4, smarts: 3 } },
    { icon: "🌱", title: "Green thumb", text: "You start a garden. Your tomatoes become famous in the neighborhood.", fx: { happy: 8, health: 4 } },
    { icon: "📱", title: "Tech wizard", text: "You finally learn video calls. Now you call everyone. Every day.", fx: { happy: 6, smarts: 4 } },
  ],
};

// ---------- Careers: your dream at 17 shapes your work life ----------
const CAREERS = {
  tech: { label: "Tech", emoji: "💻", uni: "software engineer", noUni: "IT support technician", pay: [1.5, 1.05], happy: 4 },
  medicine: { label: "Medicine", emoji: "🩺", uni: "doctor", noUni: "nursing assistant", pay: [1.7, 0.95], happy: 6 },
  business: { label: "Business", emoji: "📈", uni: "marketing manager", noUni: "shop owner", pay: [1.4, 1.1], happy: 3 },
  arts: { label: "Arts", emoji: "🎨", uni: "graphic designer", noUni: "musician", pay: [1.05, 0.8], happy: 10 },
};

const HOBBIES = [
  { key: "football", label: "Football", emoji: "⚽", hint: "+Health, team spirit", fx: { health: 8, happy: 4 } },
  { key: "music", label: "Music", emoji: "🎸", hint: "+Happiness, stage time", fx: { happy: 8, smarts: 2 } },
  { key: "art", label: "Drawing", emoji: "🎨", hint: "+Happiness, creativity", fx: { happy: 6, smarts: 4 } },
  { key: "reading", label: "Books", emoji: "📚", hint: "+Smarts", fx: { smarts: 9 } },
];

export function* lifeScript(life) {
  const s = life.stats || {};
  const name = life.country.name;
  const roll = (key) => seeded(hashString(`${life.seed}:${key}`))();
  const rng = (key) => seeded(hashString(`${life.seed}:${key}`));
  const pct = (v, fallback) => clamp(v ?? fallback) / 100;
  const gdp = s.gdp_per_capita || 10000;
  const gdpNorm = clamp(((Math.log10(gdp) - 3) / 2) * 100) / 100; // $1k → 0, $100k → 1
  const leNorm = clamp((((s.life_expectancy || 72) - 50) / 35) * 100) / 100;

  // Starting stats come from where you're born
  const st = {
    money: Math.round(15 + 50 * gdpNorm),
    happy: 60,
    health: Math.round(45 + 40 * leNorm),
    smarts: 40,
  };
  const facts = { kids: 0, grandkids: 0, rejections: 0, married: false, partner: false, salary: null, choices: [], abroad: false };
  const used = new Set();

  const scene = (type, icon, title, text, good = null, fx = {}, data = {}) => {
    for (const [k, v] of Object.entries(fx)) st[k] = clamp(st[k] + v);
    return { kind: "scene", event: { type, icon, title, text, good, fx, data, age: facts.age, stats: { ...st } } };
  };
  const surprise = (pool) => {
    const options = SURPRISES[pool].filter((e) => !used.has(e.title));
    const ev = any(options.length ? options : SURPRISES[pool]);
    used.add(ev.title);
    return scene("surprise", ev.icon, ev.title, ev.text, Object.values(ev.fx).reduce((a, b) => a + b, 0) >= 0, ev.fx);
  };
  const choose = function* (prompt, options) {
    const i = yield { kind: "choice", prompt, options, age: facts.age, stats: { ...st } };
    facts.choices.push(`${options[i].emoji} ${options[i].label}`);
    return i;
  };

  // ---------- Baby and toddler ----------
  facts.age = 1;
  if (roll("electricity") < pct(s.electricity, 90)) {
    yield scene("electricity", "💡", "Lights on!", `Your home has electricity, like ${Math.round(clamp(s.electricity ?? 90))}% of people in ${name}.`, true, { happy: 3, smarts: 3 });
  } else {
    yield scene("electricity", "🕯️", "No power at home", `Your home has no electricity, like ${Math.round(100 - clamp(s.electricity))}% of people in ${name}.`, false, { happy: -4, smarts: -2 });
  }

  facts.age = 2;
  const firstWord = any(["Mama!", "Dada!", "No!", "Food!", "Ball!", "Uh-oh!"]);
  yield scene("firstword", "🗣️", "Your first word", any([
    `Everyone waits for your first word. You say: "${firstWord}" The whole family cheers.`,
    `You point at your grandma and say "${firstWord}" She tells everyone for a year.`,
  ]), true, { happy: 6, smarts: 2 }, { word: firstWord });

  facts.age = 3;
  const poor = roll("poverty") < pct(s.extreme_poverty, 3);
  if (poor) {
    yield scene("poverty", "🪙", "Money is tight", `Your family lives in extreme poverty, like ${Math.round(s.extreme_poverty)}% of people in ${name}. But you share every meal together.`, false, { money: -15, happy: -4, health: -4 });
  }

  // ---------- Childhood ----------
  facts.age = 5;
  yield scene("school", "🎒", "First day of school", any([
    "You cry at the gate, then refuse to leave at home time.",
    "New shoes, new backpack, big nerves. You make it through the whole day!",
    "You march in like you own the place. The teacher is impressed.",
  ]), true, { smarts: 4, happy: 3 }, { firstDay: true });

  facts.age = 6;
  const hobbyIdx = yield* choose("You're 6! What do you love doing after school?", HOBBIES.map(({ label, emoji, hint }) => ({ label, emoji, hint })));
  const hobby = HOBBIES[hobbyIdx];
  facts.hobby = hobby.key;
  yield scene("hobby", hobby.emoji, `${hobby.label} kid`, any([
    `You spend every free minute on ${hobby.label.toLowerCase()}. Your parents can't stop you.`,
    `${hobby.label} becomes your thing. You're not the best yet, but you're the most excited.`,
  ]), true, hobby.fx, { hobby: hobby.key });

  facts.age = 7;
  yield surprise("child");

  facts.age = 8;
  const friendName = any(["Kofi", "Amara", "Leo", "Priya", "Mateo", "Yuki", "Zainab", "Sam", "Ama", "Chen"]);
  yield scene("bestfriend", "🤝", "Best friends forever", `You meet ${friendName}. You share lunch, secrets, and a secret handshake.`, true, { happy: 9 }, { friend: friendName });

  facts.age = 9;
  if (chance(0.6)) {
    yield scene("birthday", "🎂", "Birthday party!", any([
      "Cake, balloons, and one cousin who cries because it's not HIS birthday.",
      "You blow out the candles and wish for… well, you can't say.",
    ]), true, { happy: 7 });
  } else {
    yield surprise("child");
  }

  // School: your choice nudges the odds
  facts.age = 10;
  const study = yield* choose("You're 10. Homework or hanging out?", [
    { label: "Study hard", emoji: "📚", hint: "+Smarts, better chance to finish school" },
    { label: "Play with friends", emoji: "⚽", hint: "+Happiness, school is a bit harder" },
  ]);
  facts.age = 12;
  const primaryOdds = clamp((s.primary_completion ?? 90) + (study === 0 ? 8 : -6) + (hobby.key === "reading" ? 4 : 0)) / 100;
  const finishedPrimary = roll("primary") < primaryOdds;
  const studyFx = study === 0 ? { smarts: 10, happy: -2 } : { happy: 10, smarts: 2 };
  if (finishedPrimary) {
    yield scene("school", "🎒", "Primary school: done!", `You finish primary school, like ${Math.round(clamp(s.primary_completion ?? 90))}% of children in ${name}.`, true, { ...studyFx, smarts: studyFx.smarts + 5 });
  } else {
    yield scene("school", "🧺", "School ends early", `You leave school to help your family. Only ${Math.round(clamp(s.primary_completion))}% of children in ${name} finish primary school.`, false, { ...studyFx, money: 3 });
  }

  // Your hobby pays off (or not)
  facts.age = 12;
  const hobbyWin = chance(0.55 + (st.happy - 50) / 200);
  const hobbyText = {
    football: hobbyWin ? ["You score the winning goal in the school final!", true] : ["You miss a penalty in the final. You practice twice as hard.", false],
    music: hobbyWin ? ["You sing a solo at the school concert. Standing ovation!", true] : ["Your voice cracks during your solo. Everyone still claps.", false],
    art: hobbyWin ? ["Your painting wins the district art contest!", true] : ["Your painting doesn't win, but your teacher hangs it in class.", null],
    reading: hobbyWin ? ["You read 100 books this year and win the reading prize!", true] : ["You read so late you fall asleep in class. Oops.", false],
  }[hobby.key];
  yield scene("hobby", hobby.emoji, hobbyWin ? "Big moment!" : "Almost!", hobbyText[0], hobbyText[1], hobbyWin ? { happy: 8, smarts: 2 } : { happy: -2, smarts: 3 }, { hobby: hobby.key, win: hobbyWin });

  facts.age = 13;
  if (roll("internet") < pct(s.internet, 70)) {
    yield scene("internet", "📱", "You're online!", `You get your first phone and join the group chat. ${Math.round(clamp(s.internet ?? 70))}% of people in ${name} use the internet.`, true, { smarts: 5, happy: 5 });
  } else {
    yield scene("internet", "⚽", "Offline life", `No internet for you, like ${Math.round(100 - clamp(s.internet))}% of people in ${name}. More time outside with friends!`, false, { happy: 3, health: 4 });
  }

  // ---------- Teen years ----------
  facts.age = 14;
  const examNight = yield* choose("Big exam tomorrow… and the party of the year tonight. What do you do?", [
    { label: "Study all night", emoji: "📚", hint: "+Smarts, -fun" },
    { label: "Go to the party", emoji: "🎉", hint: "+Happiness, exam is a gamble" },
    { label: "Help a friend study", emoji: "🤝", hint: "+Smarts, +friendship" },
  ]);
  const examPass = chance([0.85, 0.45, 0.75][examNight] + (st.smarts - 50) / 300);
  yield scene("exam", examPass ? "💯" : "😬", examPass ? "You ace the exam!" : "Exam disaster",
    examPass
      ? any(["Top marks! Your parents put the paper on the fridge.", "You walk out of the exam like a movie hero."])
      : any(["You stare at question 1 for 40 minutes. It does not go well.", "You studied the wrong chapter. Classic."]),
    examPass, examPass ? [{ smarts: 8 }, { smarts: 4, happy: 10 }, { smarts: 6, happy: 5 }][examNight] : [{ smarts: -2 }, { happy: 6, smarts: -6 }, { happy: 3, smarts: -2 }][examNight], { pass: examPass });

  facts.age = 15;
  yield surprise("teen");

  // Secondary school or work
  let graduated = false;
  if (finishedPrimary) {
    facts.age = 15;
    const stay = yield* choose("You're 15. Stay in school or start earning?", [
      { label: "Stay in school", emoji: "🎓", hint: "+Smarts later, better jobs" },
      { label: "Start working", emoji: "🛠️", hint: "+Money now" },
    ]);
    facts.age = 16;
    if (stay === 0) {
      const base = (s.secondary_completion ?? 75) / Math.max(s.primary_completion ?? 90, 1);
      graduated = roll("secondary") < clamp(base * 100 + (st.smarts - 50) / 2) / 100;
      if (graduated) yield scene("graduate", "🎓", "Graduated!", "You finish secondary school. Caps in the air!", true, { smarts: 12, happy: 6 });
      else yield scene("graduate", "🛠️", "Plans change", "Money gets tight at home, so you leave school and learn a trade.", false, { money: 6, happy: -4 });
    } else {
      yield scene("graduate", "🛠️", "Early start at work", "You learn a trade and earn your first money.", null, { money: 10, smarts: 2 });
    }
  }

  // Dream career
  facts.age = 17;
  const careerKeys = Object.keys(CAREERS);
  const dream = yield* choose("You're 17. What's your dream job?", careerKeys.map((k) => ({ label: CAREERS[k].label, emoji: CAREERS[k].emoji, hint: { tech: "Build apps and websites", medicine: "Help sick people", business: "Be your own boss", arts: "Create things you love" }[k] })));
  const career = CAREERS[careerKeys[dream]];
  facts.career = careerKeys[dream];

  // ---------- Love (just for fun: same odds everywhere) ----------
  facts.age = 18;
  const confess = yield* choose("You're 18 and you have a HUGE crush. What do you do?", [
    { label: "Confess your feelings", emoji: "💌", hint: "Big risk, big reward" },
    { label: "Play it cool", emoji: "😎", hint: "Safe… but maybe nothing happens" },
    { label: "Write them a song", emoji: "🎶", hint: "Very brave. Very risky." },
  ]);
  facts.age = 19;
  const loveOdds = [0.55, 0.25, 0.45][confess];
  if (roll("love") < loveOdds) {
    facts.partner = true;
    yield scene("love", "💕", confess === 1 ? "They confess to YOU!" : "They said YES!", any(["Butterflies, long phone calls, and way too many selfies.", "You can't stop smiling. Your friends are sick of hearing about them."]), true, { happy: 15 }, {
      say: [confess === 1
        ? { who: "crush", text: any(["Um, hey... I really, really like you. Will you go out with me?", "Okay, I'm just going to say it. I like you. A lot."]), at: 2700 }
        : confess === 2
          ? { who: "crush", text: any(["Did you... write that song for me? Yes! A thousand times yes!", "That was the cheesiest song ever. I love it. Yes!"]), at: 2700 }
          : { who: "crush", text: any(["Yes! Oh my gosh, yes! I like you too!", "Wait, really? I've liked you for months!"]), at: 2700 }],
    });
    if (roll("heartbreak") < 0.25) {
      facts.age = 21;
      facts.partner = false;
      yield scene("heartbreak", "💔", "Heartbreak", "They break your heart. You cry, eat a lot of ice cream… and come back stronger.", false, { happy: -15, health: -2 }, {
        say: [{ who: "crush", text: any(["I'm so sorry... I think we should break up.", "I just... need some space. I'm sorry."]), at: 400 }],
      });
    }
  } else if (confess !== 1) {
    yield scene("heartbreak", "💔", "Friend-zoned!", "They say you're like a sibling to them. Ouch. Ice cream time.", false, { happy: -10 }, {
      say: [{ who: "crush", text: any(["Aww... that's so sweet. But you're like a brother or sister to me.", "I'm really flattered... but I like someone else. Sorry!"]), at: 400 }],
    });
  } else {
    yield scene("single", "✈️", "Main character era", "Nothing happens. You focus on yourself, your friends and your dreams.", null, { happy: 3, smarts: 3 });
  }

  // ---------- Your path after school ----------
  facts.age = 20;
  const pathOptions = [
    { label: "University", emoji: "🎓", hint: graduated ? "Study for your dream job" : "Harder without a diploma, but possible" },
    { label: "Start working", emoji: "💼", hint: "Earn money right away" },
    { label: "Move abroad", emoji: "✈️", hint: "New country, new chances, homesick" },
  ];
  const path = yield* choose(`You're 20. What's next for you, future ${career.label.toLowerCase()} star?`, pathOptions);
  let uni = false;
  if (path === 0) {
    uni = roll("university") < (graduated ? 0.85 : 0.35) + (st.smarts - 50) / 300;
    yield uni
      ? scene("graduate", "🎓", "University life!", "Late-night studying, cheap noodles, and lifelong friends. You graduate!", true, { smarts: 14, money: -6, happy: 5 })
      : scene("graduate", "🛠️", "University says no", "Your application isn't accepted this year. You start working and learn on the job.", false, { happy: -5, smarts: 3 });
  } else if (path === 1) {
    yield scene("income", "💼", "First real job", "Early mornings, a tiny paycheck, and a boss who loves meetings.", null, { money: 8, smarts: 3 }, { salary: null });
  } else {
    facts.abroad = true;
    yield scene("abroad", "✈️", "You move abroad!", any([
      "New city, new language, new food. You miss home every day, but you're growing fast.",
      "You land with one suitcase and a big dream. The first winter is brutal.",
    ]), null, { money: 6, happy: -4, smarts: 8 });
  }

  // ---------- Work: mini-game + real unemployment ----------
  facts.age = 22;
  const job = uni ? career.uni : career.noUni;
  const interview = yield { kind: "minigame", game: "interview", title: `Interview: ${job}`, hint: "Tap the ⭐ great answers. Avoid the 💩 bad ones!", age: facts.age, stats: { ...st } };
  const unemp = s.unemployment ?? 6;
  const rejectOdds = clamp((unemp / 100) * 3 + 0.2 - interview * 0.025 - (uni ? 0.08 : 0), 0.05, 0.8);
  const r = rng("rejections");
  let rejections = 0;
  while (rejections < 4 && r() < rejectOdds) rejections += 1;
  facts.rejections = rejections;
  facts.job = job;
  yield scene("job", "📝", rejections ? "Job hunt" : "Hired on the first try!",
    rejections
      ? `Rejected ${rejections} time${rejections > 1 ? "s" : ""}… but you keep trying and finally: HIRED as a ${job}! Unemployment in ${name} is about ${unemp.toFixed(1)}%.`
      : `You nailed it with ${interview} great answers! You're a ${job} now. Unemployment in ${name} is about ${unemp.toFixed(1)}%.`,
    true, { money: 10, happy: (rejections ? 2 : 8) + career.happy }, {
      rejections,
      career: facts.career,
      say: [
        ...[...Array(rejections)].map((_, i) => ({
          who: "boss",
          text: ["Sorry, we chose another candidate.", "Unfortunately, the position has been filled.", "We'll keep your résumé on file.", "Not this time, sorry."][i % 4],
          at: 600 + i * 1800,
        })),
        { who: "boss", text: rejections ? `Congratulations! You're our new ${job}!` : `Wow, impressive! You're hired as our ${job}!`, at: 600 + rejections * 1800 },
      ],
    });

  facts.age = 25;
  const coins = yield { kind: "minigame", game: "coins", title: "Payday!", hint: "Tap the 💵 and 🪙 before they fall. Avoid the 🧾 bills!", age: facts.age, stats: { ...st } };
  const skill = graduated ? 1.2 : finishedPrimary ? 1 : 0.75;
  const pay = uni ? career.pay[0] : career.pay[1];
  const salary = Math.round(gdp * skill * pay * (facts.abroad ? 1.6 : 1) * Math.exp((rng("salary")() - 0.5) * 0.7) * (1 + coins * 0.01));
  facts.salary = salary;
  yield scene("income", "💰", "Payday!", `As a ${job}, you earn about $${salary.toLocaleString()} a year. The average in ${name} is $${Math.round(gdp).toLocaleString()} (adjusted for local prices).`, null,
    { money: Math.round(8 + 25 * gdpNorm + coins), happy: 4 }, { salary, career: facts.career });

  facts.age = 26;
  yield surprise("adult");

  // ---------- Family (real fertility rate) ----------
  facts.age = 27;
  if (!facts.partner && roll("meet-later") < 0.6) {
    facts.partner = true;
    yield scene("love", "💕", "You meet someone special", any([
      "At a friend's party, you laugh at the same terrible joke. That's it. You're in love.",
      "You both reach for the last mango at the market. You let them have it. Smooth.",
    ]), true, { happy: 12 }, {
      say: [{ who: "crush", text: any(["Haha, that joke was terrible. I love it! What's your name?", "You can have half of it. I'm... really glad I met you."]), at: 2700 }],
    });
  }
  if (facts.partner) {
    facts.age = 28;
    const big = yield* choose("Wedding time! What kind of wedding?", [
      { label: "Huge party", emoji: "🎉", hint: "+++Happiness, costs money" },
      { label: "Small & simple", emoji: "💍", hint: "+Happiness, saves money" },
      { label: "Run away to a beach", emoji: "🏝️", hint: "Just the two of you" },
    ]);
    facts.married = true;
    yield scene("wedding", "💍", ["The party of the year!", "A sweet little wedding", "Beach wedding!"][big],
      ["300 guests, a live band, and your uncle dances on a table.", "Just your favorite people, good food and lots of love.", "Barefoot in the sand, the waves as your music. Your mom is a little mad."][big],
      true, [{ happy: 15, money: -12 }, { happy: 9, money: -2 }, { happy: 12, money: -5 }][big], {
        say: [{ who: "crush", text: "I do!", at: 1800 }],
      });

    facts.age = 30;
    const fert = s.fertility ?? 2.3;
    const caught = yield { kind: "minigame", game: "babies", title: "The stork is back!", hint: "Catch the 👶 bundles before they land!", age: facts.age, stats: { ...st } };
    const kids = Math.min(poisson(rng("kids"), fert * 0.9), 8);
    facts.kids = kids;
    if (kids) {
      yield scene("kids", "🍼", `${kids} kid${kids > 1 ? "s" : ""}!`, `You caught ${caught} bundles! Families in ${name} have about ${fert.toFixed(1)} kids on average.`, true, { happy: 12, money: -4 * kids, health: -3 }, { kids });
    } else {
      yield scene("nokids", "🐶", "Just the two of you", `No kids, but a very spoiled dog. Families in ${name} have about ${fert.toFixed(1)} kids on average.`, null, { happy: 6, money: 4 }, { kids: 0 });
    }
  } else {
    facts.age = 29;
    yield scene("single", "🌍", "Solo adventures", "You stay single and fill your life with friends, travel and big plans.", null, { happy: 6 });
  }

  // A home
  facts.age = 32;
  const home = yield* choose("Where do you want to live?", [
    { label: "Buy a house", emoji: "🏠", hint: "Big loan, big pride" },
    { label: "Keep renting", emoji: "🏢", hint: "Flexible and cheaper" },
    { label: "Build on family land", emoji: "🧱", hint: "Slow, but it's yours" },
  ]);
  const homeOk = home === 1 || chance(0.35 + st.money / 150);
  yield scene("house", ["🏠", "🏢", "🧱"][home], [homeOk ? "Home sweet home!" : "House hunting stress", "Renting life", homeOk ? "Brick by brick" : "Building takes forever"][home],
    [homeOk ? "You get the keys to your own house. You dance in the empty living room." : "Every house is too expensive. You save for three more years before you buy.",
      "No repairs to worry about, and you can move whenever you want.",
      homeOk ? "It takes five years, but you build your own house, room by room." : "Money runs out halfway. The house waits, half-finished, for a while."][home],
    home === 1 ? null : homeOk, [homeOk ? { money: -10, happy: 12 } : { happy: -4, money: 4 }, { money: 4, happy: 2 }, homeOk ? { money: -6, happy: 14 } : { money: -4, happy: -3 }][home], { kind: home, ok: homeOk, partner: facts.partner });

  // ---------- Career ----------
  facts.age = 34;
  const business = yield* choose("A friend wants to start a business with you. Do it?", [
    { label: "Stay in my safe job", emoji: "🏢", hint: "Steady and safe" },
    { label: "Start the business!", emoji: "🚀", hint: "Could win big… or flop" },
  ]);
  facts.age = 36;
  yield surprise("adult");

  facts.age = 40;
  if (business === 1) {
    const winOdds = clamp(25 + st.smarts / 3 + st.money / 5) / 100;
    if (roll("business") < winOdds) {
      yield scene("career", "🚀", "Your business takes off!", any(["Customers love it. You hire 20 people and buy your mom a new house.", "Your little idea becomes the talk of the town."]), true, { money: 25, happy: 12 }, { promoted: true, career: facts.career });
    } else {
      yield scene("career", "📦", "The business flops", "You lose a lot of money… but learn a LOT. You bounce back with a new job.", false, { money: -15, happy: -6, smarts: 6 }, { promoted: false, career: facts.career });
    }
  } else if (roll("promotion") < clamp(40 + st.smarts / 3) / 100) {
    yield scene("career", "📈", "Big promotion!", `You become a senior ${job}. New title, bigger paycheck.`, true, { money: 12, happy: 6 }, { promoted: true, career: facts.career });
  } else {
    yield scene("career", "📦", "Plot twist at work", "Your company cuts jobs. You pack your box… then bounce back somewhere new.", false, { money: -6, happy: -5 }, { promoted: false, career: facts.career });
  }

  facts.age = 45;
  const giving = yield* choose("You're 45 and things are stable. What do you do with extra money?", [
    { label: "Help family back home", emoji: "🤲", hint: "+Happiness, -money" },
    { label: "Invest it", emoji: "📈", hint: "Could grow… or shrink" },
    { label: "Buy your dream car", emoji: "🚗", hint: "+Fun right now" },
  ]);
  if (giving === 0) {
    yield scene("charity", "🤲", "Giving back", "You pay school fees for your nieces and nephews. Your family will never forget it.", true, { happy: 12, money: -8 });
  } else if (giving === 1) {
    const up = chance(0.6);
    yield scene("career", up ? "📈" : "📉", up ? "Smart investment!" : "The market crashes", up ? "Your investment doubles. Future you is very happy." : "Your investment loses half its value. Ouch.", up, up ? { money: 16 } : { money: -10, happy: -4 }, { promoted: up, career: facts.career });
  } else {
    yield scene("moment", "🚗", "Dream car!", "You drive it slowly through your old neighborhood so EVERYONE sees.", true, { happy: 10, money: -10 }, { props: ["🚗", "✨", "😎"] });
  }

  facts.age = 50;
  const travel = yield* choose("You're 50! What's the plan for your savings?", [
    { label: "Save it", emoji: "🐷", hint: "+Money for later" },
    { label: "Travel the world", emoji: "✈️", hint: "+Happiness now" },
  ]);
  facts.age = 52;
  yield travel === 0
    ? scene("income", "🐷", "Piggy bank power", "You save and invest. Future you says thank you.", null, { money: 14 }, { salary: null })
    : scene("abroad", "✈️", "World tour!", "Paris, Accra, Tokyo, Rio… your phone is 90% food photos now.", true, { happy: 15, money: -10 });

  facts.age = 55;
  yield surprise("older");

  if (facts.kids && roll("grandkids") < 0.85) {
    facts.age = 58;
    const grandkids = Math.max(1, Math.min(poisson(rng("grandkid-count"), facts.kids * 1.3), 12));
    facts.grandkids = grandkids;
    yield scene("grandkids", "👨‍👩‍👧‍👦", "Grandparent era!", `Your kids have kids! ${grandkids} grandkid${grandkids > 1 ? "s" : ""} running around your house.`, true, { happy: 12 }, { grandkids });
  }

  facts.age = 62;
  const retire = yield* choose("You're 62. Time to retire?", [
    { label: "Retire and relax", emoji: "🏖️", hint: "+Health, +happiness" },
    { label: "Keep working", emoji: "💼", hint: "+Money" },
    { label: "Start a charity", emoji: "💛", hint: "Leave something behind" },
  ]);
  yield [
    scene("retire", "🏖️", "Retired!", "No alarm clock, ever again. You sleep in until 7 a.m. (old habits).", true, { health: 8, happy: 10 }),
    scene("career", "💼", "Still the boss", `Everyone at work calls you for advice. You're the most respected ${job} around.`, true, { money: 12, happy: 2 }, { promoted: true, career: facts.career }),
    scene("charity", "💛", "Your charity", any(["You start a scholarship for kids from your old school.", "You open a free library in your hometown."]), true, { happy: 14, money: -8 }),
  ][retire];

  facts.age = 66;
  yield surprise("older");

  // ---------- The ending (no death: the movie ends on the porch) ----------
  const oldAge = clamp(Math.round((s.life_expectancy || 72) + 5 + (st.health - 50) / 5 + (Math.random() - 0.5) * 10), 70, 99);
  facts.age = oldAge;
  facts.rich = st.money >= 60;
  const family = facts.grandkids ? `${facts.grandkids} grandkids` : facts.kids ? `your ${facts.kids} kid${facts.kids > 1 ? "s" : ""}` : "your best friends";
  yield facts.rich
    ? scene("old", "🏡", "Legacy unlocked", `You're ${oldAge}, rocking on the porch of the home you built. Comfortable, proud, and leaving a legacy for ${family}.`, true, {}, { rich: true, kids: facts.kids, grandkids: facts.grandkids })
    : scene("old", "🌅", "A simple, full life", `You're ${oldAge}. Money was always tight, but your home is full of laughter, stories and ${family}.`, null, {}, { rich: false, kids: facts.kids, grandkids: facts.grandkids });

  return { stats: { ...st }, facts: { ...facts, oldAge, friend: friendName } };
}

export const lifeScore = (st) => Math.round((st.money + st.happy + st.health + st.smarts) / 4);
