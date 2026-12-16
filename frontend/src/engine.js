// The life game. The backend picks WHERE you're born (weighted by real births) and sends that
// country's real World Bank numbers. This script plays your life chapter by chapter:
// your country's odds + your choices + mini-game scores decide what happens.
//
// It's a generator function: it "yields" one beat at a time to the app:
//   { kind: "scene", event }                         → a cartoon scene plays
//   { kind: "choice", prompt, options }              → app waits; next(index) continues
//   { kind: "minigame", game, title, hint }          → app waits; next(score) continues
// Every random roll uses the life's seed + a fixed name, so the same life link gives the
// same luck, and a friend can replay your life and try different choices.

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

const CHILD_EVENTS = [
  { icon: "🐐", title: "A goat ate your homework", text: "Your teacher does NOT believe you. (It's true!)", fx: { happy: 5, smarts: -2 } },
  { icon: "🐶", title: "You adopt a puppy", text: "Best. Day. Ever. You name it Captain Fluffles.", fx: { happy: 12 } },
  { icon: "🌳", title: "Tree-climbing accident", text: "You fall out of a mango tree and break your arm. Cool cast though!", fx: { health: -8, happy: -2 } },
  { icon: "🏆", title: "Spelling bee champion", text: "You spell 'necessary' right. The crowd goes wild.", fx: { smarts: 8, happy: 5 } },
  { icon: "🎂", title: "Surprise party", text: "Your whole street shows up for your birthday.", fx: { happy: 10 } },
];
const TEEN_EVENTS = [
  { icon: "📹", title: "You go viral!", text: "Your dance video gets 2 million views. Your mom is very confused.", fx: { happy: 10, money: 3 } },
  { icon: "🚽", title: "Phone down the toilet", text: "Splash. Gone. You're offline for a week.", fx: { happy: -6, money: -3 } },
  { icon: "🎸", title: "You start a band", text: "You only know three chords. You play them LOUD.", fx: { happy: 8 } },
  { icon: "🤢", title: "Street food betrayal", text: "That suspicious snack was a mistake. A big one.", fx: { health: -5, happy: -3 } },
  { icon: "🧑‍🏫", title: "A teacher believes in you", text: "One great teacher changes everything.", fx: { smarts: 10, happy: 4 } },
];
const ADULT_EVENTS = [
  { icon: "🎟️", title: "Lucky ticket!", text: "You win a small lottery prize. Snacks for everyone!", fx: { money: 12, happy: 5 } },
  { icon: "🚗", title: "Car trouble", text: "Your car breaks down on the highway. In the rain. Of course.", fx: { money: -8, happy: -3 } },
  { icon: "🏃", title: "Marathon finisher", text: "42 km later, you can't feel your legs. Worth it.", fx: { health: 10, happy: 5 } },
  { icon: "🍕", title: "Pizza era", text: "You discover late-night pizza. Your belly discovers it too.", fx: { health: -6, happy: 6 } },
  { icon: "🐓", title: "Rooster neighbor", text: "Your neighbor's rooster starts at 4 a.m. Every. Single. Day.", fx: { happy: -4, health: -2 } },
  { icon: "🎤", title: "Karaoke legend", text: "You sing one song and the whole restaurant joins in.", fx: { happy: 8 } },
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
  const facts = { kids: 0, grandkids: 0, rejections: 0, married: false, partner: false, salary: null, choices: [] };

  const scene = (type, icon, title, text, good = null, fx = {}, data = {}) => {
    for (const [k, v] of Object.entries(fx)) st[k] = clamp(st[k] + v);
    return { kind: "scene", event: { type, icon, title, text, good, fx, data, age: facts.age, stats: { ...st } } };
  };
  const pickEvent = (list, key) => list[Math.floor(roll(key) * list.length)];
  const surprise = (ev) => scene("surprise", ev.icon, ev.title, ev.text, Object.values(ev.fx).reduce((a, b) => a + b, 0) >= 0, ev.fx);
  const choose = function* (key, prompt, options) {
    const i = yield { kind: "choice", prompt, options, age: facts.age, stats: { ...st } };
    facts.choices.push(options[i].label);
    return i;
  };

  // ---------- Childhood ----------
  facts.age = 1;
  if (roll("electricity") < pct(s.electricity, 90)) {
    yield scene("electricity", "💡", "Lights on!", `Your home has electricity, like ${Math.round(clamp(s.electricity ?? 90))}% of people in ${name}.`, true, { happy: 3, smarts: 3 });
  } else {
    yield scene("electricity", "🕯️", "No power at home", `Your home has no electricity, like ${Math.round(100 - clamp(s.electricity))}% of people in ${name}.`, false, { happy: -4, smarts: -2 });
  }

  facts.age = 3;
  const poor = roll("poverty") < pct(s.extreme_poverty, 3);
  if (poor) {
    yield scene("poverty", "🪙", "Money is tight", `Your family lives in extreme poverty, like ${Math.round(s.extreme_poverty)}% of people in ${name}. But you share every meal together.`, false, { money: -15, happy: -4, health: -4 });
  }

  facts.age = 7;
  yield surprise(pickEvent(CHILD_EVENTS, "child-event"));

  // School: your choice nudges the odds
  facts.age = 10;
  const study = yield* choose("study", "You're 10. Homework or hanging out?", [
    { label: "Study hard", emoji: "📚", hint: "+Smarts, better chance to finish school" },
    { label: "Play with friends", emoji: "⚽", hint: "+Happiness, school is a bit harder" },
  ]);
  facts.age = 12;
  const primaryOdds = clamp((s.primary_completion ?? 90) + (study === 0 ? 8 : -6)) / 100;
  const finishedPrimary = roll("primary") < primaryOdds;
  const studyFx = study === 0 ? { smarts: 10, happy: -2 } : { happy: 10, smarts: 2 };
  if (finishedPrimary) {
    yield scene("school", "🎒", "Primary school: done!", `You finish primary school, like ${Math.round(clamp(s.primary_completion ?? 90))}% of children in ${name}.`, true, { ...studyFx, smarts: studyFx.smarts + 5 });
  } else {
    yield scene("school", "🧺", "School ends early", `You leave school to help your family. Only ${Math.round(clamp(s.primary_completion))}% of children in ${name} finish primary school.`, false, { ...studyFx, money: 3 });
  }

  facts.age = 13;
  if (roll("internet") < pct(s.internet, 70)) {
    yield scene("internet", "📱", "You're online!", `You get your first phone and join the group chat. ${Math.round(clamp(s.internet ?? 70))}% of people in ${name} use the internet.`, true, { smarts: 5, happy: 5 });
  } else {
    yield scene("internet", "⚽", "Offline life", `No internet for you, like ${Math.round(100 - clamp(s.internet))}% of people in ${name}. More football with friends!`, false, { happy: 3, health: 4 });
  }

  // Secondary school or work
  facts.age = 15;
  let graduated = false;
  if (finishedPrimary) {
    const stay = yield* choose("secondary", "You're 15. Stay in school or start earning?", [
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

  facts.age = 17;
  yield surprise(pickEvent(TEEN_EVENTS, "teen-event"));

  // ---------- Love ----------
  facts.age = 18;
  const confess = yield* choose("crush", "You're 18 and you have a HUGE crush. What do you do?", [
    { label: "Confess your feelings", emoji: "💌", hint: "Big risk, big reward" },
    { label: "Play it cool", emoji: "😎", hint: "Safe… but maybe nothing happens" },
  ]);
  facts.age = 19;
  const loveOdds = confess === 0 ? 0.55 : 0.25;
  if (roll("love") < loveOdds) {
    facts.partner = true;
    yield scene("love", "💕", confess === 0 ? "They said YES!" : "They confess to YOU!", "Butterflies, long phone calls, and way too many selfies.", true, { happy: 15 }, {
      say: [confess === 0
        ? { who: "crush", text: "Yes! Oh my gosh, yes! I like you too!", at: 2700 }
        : { who: "crush", text: "Um, hey... I really, really like you. Will you go out with me?", at: 2700 }],
    });
    if (roll("heartbreak") < 0.25) {
      facts.age = 21;
      facts.partner = false;
      yield scene("heartbreak", "💔", "Heartbreak", "They break your heart. You cry, eat a lot of ice cream… and come back stronger.", false, { happy: -15, health: -2 }, {
        say: [{ who: "crush", text: "I'm so sorry... I think we should break up.", at: 400 }],
      });
    }
  } else if (confess === 0) {
    yield scene("heartbreak", "💔", "Friend-zoned!", "They say you're like a sibling to them. Ouch. Ice cream time.", false, { happy: -10 }, {
      say: [{ who: "crush", text: "Aww... that's so sweet. But you're like a brother or sister to me.", at: 400 }],
    });
  } else {
    yield scene("single", "✈️", "Main character era", "Nothing happens. You focus on yourself, your friends and your dreams.", null, { happy: 3, smarts: 3 });
  }

  // ---------- Work: mini-game + real unemployment ----------
  facts.age = 22;
  const interview = yield { kind: "minigame", game: "interview", title: "Job interview!", hint: "Tap the ⭐ great answers. Avoid the 💩 bad ones!", age: facts.age, stats: { ...st } };
  const unemp = s.unemployment ?? 6;
  const rejectOdds = clamp((unemp / 100) * 3 + 0.2 - interview * 0.025, 0.05, 0.8);
  const r = rng("rejections");
  let rejections = 0;
  while (rejections < 4 && r() < rejectOdds) rejections += 1;
  facts.rejections = rejections;
  yield scene("job", "📝", rejections ? "Job hunt" : "Hired on the first try!",
    rejections
      ? `Rejected ${rejections} time${rejections > 1 ? "s" : ""}… but you keep trying and finally: HIRED! Unemployment in ${name} is about ${unemp.toFixed(1)}%.`
      : `You nailed it with ${interview} great answers! Unemployment in ${name} is about ${unemp.toFixed(1)}%.`,
    true, { money: 10, happy: rejections ? 2 : 8 }, {
      rejections,
      say: [
        ...[...Array(rejections)].map((_, i) => ({
          who: "boss",
          text: ["Sorry, we chose another candidate.", "Unfortunately, the position has been filled.", "We'll keep your résumé on file.", "Not this time, sorry."][i % 4],
          at: 600 + i * 1800,
        })),
        { who: "boss", text: rejections ? "Congratulations! You're hired! Welcome to the team!" : "Wow, impressive! You're hired!", at: 600 + rejections * 1800 },
      ],
    });

  facts.age = 25;
  const coins = yield { kind: "minigame", game: "coins", title: "Payday!", hint: "Tap the 💵 and 🪙 before they fall. Avoid the 🧾 bills!", age: facts.age, stats: { ...st } };
  const skill = graduated ? 1.35 : finishedPrimary ? 1 : 0.75;
  const salary = Math.round(gdp * skill * Math.exp((rng("salary")() - 0.5) * 0.7) * (1 + coins * 0.01));
  facts.salary = salary;
  yield scene("income", "💰", "Payday!", `You earn about $${salary.toLocaleString()} a year. The average in ${name} is $${Math.round(gdp).toLocaleString()} (adjusted for local prices).`, null,
    { money: Math.round(8 + 25 * gdpNorm + coins), happy: 4 }, { salary });

  // ---------- Family ----------
  facts.age = 27;
  if (!facts.partner) {
    if (roll("meet-later") < 0.6) {
      facts.partner = true;
      yield scene("love", "💕", "You meet someone special", "At a friend's party, you laugh at the same terrible joke. That's it. You're in love.", true, { happy: 12 }, {
        say: [{ who: "crush", text: "Haha, that joke was terrible. I love it! What's your name?", at: 2700 }],
      });
    }
  }
  if (facts.partner) {
    facts.age = 28;
    const big = yield* choose("wedding", "Wedding time! What kind of wedding?", [
      { label: "Huge party", emoji: "🎉", hint: "+++Happiness, costs money" },
      { label: "Small & simple", emoji: "💍", hint: "+Happiness, saves money" },
    ]);
    facts.married = true;
    yield scene("wedding", "💍", big === 0 ? "The party of the year!" : "A sweet little wedding",
      big === 0 ? "300 guests, a live band, and your uncle dances on a table." : "Just your favorite people, good food and lots of love.",
      true, big === 0 ? { happy: 15, money: -12 } : { happy: 9, money: -2 }, {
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

  // ---------- Career ----------
  facts.age = 33;
  const business = yield* choose("career", "A friend wants to start a business with you. Do it?", [
    { label: "Stay in my safe job", emoji: "🏢", hint: "Steady and safe" },
    { label: "Start the business!", emoji: "🚀", hint: "Could win big… or flop" },
  ]);
  facts.age = 35;
  yield surprise(pickEvent(ADULT_EVENTS, "adult-event"));

  facts.age = 40;
  if (business === 1) {
    const winOdds = clamp(25 + st.smarts / 3 + st.money / 5) / 100;
    if (roll("business") < winOdds) {
      yield scene("career", "🚀", "Your business takes off!", "Customers love it. You hire 20 people and buy your mom a new house.", true, { money: 25, happy: 12 }, { promoted: true });
    } else {
      yield scene("career", "📦", "The business flops", "You lose a lot of money… but learn a LOT. You bounce back with a new job.", false, { money: -15, happy: -6, smarts: 6 }, { promoted: false });
    }
  } else if (roll("promotion") < clamp(40 + st.smarts / 3) / 100) {
    yield scene("career", "📈", "Big promotion!", "Your hard work pays off. New title, bigger paycheck.", true, { money: 12, happy: 6 }, { promoted: true });
  } else {
    yield scene("career", "📦", "Plot twist at work", "Your company cuts jobs. You pack your box… then bounce back somewhere new.", false, { money: -6, happy: -5 }, { promoted: false });
  }

  facts.age = 50;
  const travel = yield* choose("fifty", "You're 50! What's the plan for your savings?", [
    { label: "Save it", emoji: "🐷", hint: "+Money for later" },
    { label: "Travel the world", emoji: "✈️", hint: "+Happiness now" },
  ]);
  facts.age = 52;
  yield travel === 0
    ? scene("income", "🐷", "Piggy bank power", "You save and invest. Future you says thank you.", null, { money: 14 }, { salary: null })
    : scene("single", "✈️", "World tour!", "Paris, Accra, Tokyo, Rio… your phone is 90% food photos now.", true, { happy: 15, money: -10 });

  if (facts.kids && roll("grandkids") < 0.85) {
    facts.age = 58;
    const grandkids = Math.max(1, Math.min(poisson(rng("grandkid-count"), facts.kids * 1.3), 12));
    facts.grandkids = grandkids;
    yield scene("grandkids", "👨‍👩‍👧‍👦", "Grandparent era!", `Your kids have kids! ${grandkids} grandkid${grandkids > 1 ? "s" : ""} running around your house.`, true, { happy: 12 }, { grandkids });
  }

  // ---------- The ending (no death: the movie ends on the porch) ----------
  const oldAge = clamp(Math.round((s.life_expectancy || 72) + 5 + (st.health - 50) / 5 + (roll("old-age") - 0.5) * 10), 62, 99);
  facts.age = oldAge;
  facts.rich = st.money >= 60;
  const family = facts.grandkids ? `${facts.grandkids} grandkids` : facts.kids ? `your ${facts.kids} kid${facts.kids > 1 ? "s" : ""}` : "your best friends";
  yield facts.rich
    ? scene("old", "🏡", "Legacy unlocked", `You're ${oldAge}, rocking on the porch of the home you built. Comfortable, proud, and leaving a legacy for ${family}.`, true, {}, { rich: true, kids: facts.kids, grandkids: facts.grandkids })
    : scene("old", "🌅", "A simple, full life", `You're ${oldAge}. Money was always tight, but your home is full of laughter, stories and ${family}.`, null, {}, { rich: false, kids: facts.kids, grandkids: facts.grandkids });

  return { stats: { ...st }, facts: { ...facts, oldAge } };
}

export const lifeScore = (st) => Math.round((st.money + st.happy + st.health + st.smarts) / 4);
