"""Simulates one human life, like a movie, using real World Bank odds for the country you are born in.

Real data drives: where you're born, electricity, poverty, school, internet, income, how hard it is
to find a job (unemployment rate), how many kids you have (fertility rate) and how long you live.
Love, heartbreak and career twists are random fun, the same odds everywhere.
"""
import json
import math
import random
import re
import secrets
from pathlib import Path

DATA = json.loads((Path(__file__).parent / "data" / "countries.json").read_text())
WEIGHTS = [c["births_per_year"] for c in DATA]
TOTAL_BIRTHS = sum(WEIGHTS)
BY_CODE = {c["code"]: c for c in DATA}

# A life ID is the random seed. Same ID = same life, so lives can be shared without a database.
SEED_PATTERN = re.compile(r"^[A-Za-z0-9_-]{8,32}$")

STAT_KEYS = [
    "population", "births_per_year", "under5_mortality", "life_expectancy",
    "gdp_per_capita", "primary_completion", "secondary_completion",
    "electricity", "internet", "extreme_poverty", "fertility", "unemployment",
]
COUNTRY_KEYS = ["code", "iso2", "name", "region", "income_level", "lat", "lng"]

# Used only when the World Bank has no number for a country.
DEFAULT_FERTILITY = 2.3
DEFAULT_UNEMPLOYMENT = 6.0


def new_seed():
    return secrets.token_urlsafe(9)  # 12 random URL-safe characters


def chance(percent):
    """Turn a percentage like 87.5 into a probability between 0 and 1."""
    return max(0.0, min(1.0, percent / 100))


def stats(c):
    return {k: c.get(k) for k in STAT_KEYS}


def poisson(rng, mean):
    """Random whole number with the given average (used for number of kids)."""
    limit, k, p = math.exp(-mean), 0, 1.0
    while True:
        p *= rng.random()
        if p <= limit:
            return k
        k += 1


def family_words(kids, grandkids):
    if grandkids:
        return f"{grandkids} grandkid{'s' if grandkids != 1 else ''}"
    if kids:
        return f"your {kids} kid{'s' if kids != 1 else ''}"
    return "good friends"


def simulate(seed):
    rng = random.Random(seed)
    c = rng.choices(DATA, weights=WEIGHTS, k=1)[0]
    name = c["name"]
    sex = "girl" if rng.random() < 0.488 else "boy"  # slightly more boys are born worldwide
    events = []

    def add(age, kind, icon, title, text, good=None, **data):
        events.append({"age": age, "type": kind, "icon": icon, "title": title, "text": text, "good": good, "data": data})

    # ---------- Childhood ----------
    add(0, "born", "👶", "Welcome to the world!",
        f"You are born a {sex} in {name}, one of about {c['births_per_year']:,} babies born there this year.")

    if "electricity" in c:
        e = min(c["electricity"], 100)
        if rng.random() < chance(e):
            add(1, "electricity", "💡", "Lights on!",
                f"Your home has electricity, like {e:.0f}% of people in {name}.", True)
        else:
            add(1, "electricity", "🕯️", "No power at home",
                f"Your home has no electricity, like {100 - e:.0f}% of people in {name}.", False)

    poor = "extreme_poverty" in c and rng.random() < chance(c["extreme_poverty"])
    if poor:
        add(3, "poverty", "🪙", "Money is tight",
            f"Your family lives in extreme poverty, like {c['extreme_poverty']:.0f}% of people in {name}. "
            "But you share every meal together.", False)

    finished_primary = rng.random() < chance(min(c.get("primary_completion", 90), 100))
    if "primary_completion" in c:
        p = min(c["primary_completion"], 100)
        if finished_primary:
            add(12, "school", "🎒", "Primary school: done!",
                f"You finish primary school, like {p:.0f}% of children in {name}.", True)
        else:
            add(12, "school", "🧺", "School ends early",
                f"You leave school to help your family. Only {p:.0f}% of children in {name} finish primary school.", False)

    if "internet" in c:
        i = min(c["internet"], 100)
        if rng.random() < chance(i):
            add(13, "internet", "📱", "You're online!",
                f"You get your first phone and join the group chat. {i:.0f}% of people in {name} use the internet.", True)
        else:
            add(13, "internet", "⚽", "Offline life",
                f"No internet for you, like {100 - i:.0f}% of people in {name}. More football with friends!", False)

    graduated = False
    if finished_primary and "secondary_completion" in c:
        p = chance(c["secondary_completion"]) / max(chance(c.get("primary_completion", 100)), 0.01)
        graduated = rng.random() < min(p, 1)
        if graduated:
            add(16, "graduate", "🎓", "Graduated!", "You finish secondary school. Caps in the air!", True)
        else:
            add(16, "graduate", "🛠️", "Early start at work",
                "You leave school before finishing secondary school and learn a trade.", False)

    # ---------- Love (just for fun: same odds everywhere) ----------
    love_age = rng.randint(17, 21)
    if rng.random() < 0.85:
        add(love_age, "love", "💕", "You meet someone special",
            "Butterflies, long phone calls, and way too many selfies.", True)
        if rng.random() < 0.45:
            add(love_age + rng.randint(1, 2), "heartbreak", "💔", "Heartbreak",
                "They break your heart. You cry, eat a lot of ice cream… and come back stronger.", False)
    else:
        add(love_age, "single", "✈️", "Main character era",
            "No romance yet. You focus on yourself, your friends and your dreams.", None)

    # ---------- Work (real unemployment rate) ----------
    unemp = c.get("unemployment") or DEFAULT_UNEMPLOYMENT
    reject_odds = min(0.75, max(0.15, unemp / 100 * 3 + 0.15))
    rejections = 0
    while rejections < 4 and rng.random() < reject_odds:
        rejections += 1
    job_age = rng.randint(21, 23)
    if rejections:
        add(job_age, "job", "📝", "Job hunt",
            f"Rejected {rejections} time{'s' if rejections > 1 else ''}… but you keep trying and finally: HIRED! "
            f"Unemployment in {name} is about {unemp:.1f}%.", True, rejections=rejections)
    else:
        add(job_age, "job", "📝", "Hired on the first try!",
            f"Your first interview goes great. Unemployment in {name} is about {unemp:.1f}%.", True, rejections=0)

    gdp = c.get("gdp_per_capita")
    skill = 1.35 if graduated else 1.0 if finished_primary else 0.75
    salary = None
    if gdp:
        salary = gdp * skill * math.exp(rng.gauss(0, 0.35))
        add(25, "income", "💰", "Payday!",
            f"You earn about ${salary:,.0f} a year. The average in {name} is ${gdp:,.0f} (adjusted for local prices).",
            None, salary=round(salary))

    # ---------- Family (real fertility rate) ----------
    married = rng.random() < 0.75
    wed_age = rng.randint(26, 32)
    kids = 0
    if married:
        add(wed_age, "wedding", "💍", "Wedding day!", "You marry your favorite person. Everyone dances way too much.", True)
        fert = c.get("fertility") or DEFAULT_FERTILITY
        kids = min(poisson(rng, fert * 0.9), 8)
        if kids:
            add(wed_age + rng.randint(1, 3), "kids", "🍼", f"{kids} kid{'s' if kids > 1 else ''}!",
                f"The stork is back! Families in {name} have about {fert:.1f} kids on average.", True, kids=kids)
        else:
            add(wed_age + 3, "nokids", "🐶", "Just the two of you",
                "No kids, but a very spoiled dog and lots of naps.", None, kids=0)
    else:
        add(wed_age, "single", "🌍", "Solo adventures", "You stay single and fill your life with friends and adventures.", None)

    promoted = rng.random() < 0.55
    if promoted:
        add(40, "career", "📈", "Big promotion!", "Your hard work pays off. New title, bigger paycheck.", True, promoted=True)
    else:
        add(40, "career", "📦", "Plot twist at work",
            "Your company cuts jobs. You pack your box… then bounce back somewhere new.", False, promoted=False)

    grandkids = 0
    if kids and rng.random() < 0.85:
        grandkids = max(1, min(poisson(rng, kids * 1.3), 12))
        add(rng.randint(52, 60), "grandkids", "👨‍👩‍👧‍👦", "Grandparent era!",
            f"Your kids have kids! {grandkids} grandkid{'s' if grandkids > 1 else ''} running around your house.",
            True, grandkids=grandkids)

    # ---------- Old age (no death: the movie ends on the porch) ----------
    life_exp = c.get("life_expectancy") or 72
    old_age = max(60, min(98, round(rng.gauss(life_exp + 5, 6))))
    old_age = max(old_age, max(e["age"] for e in events) + 5)
    wealth = (
        0.5 * max(0, min(1, (math.log10(gdp) - 3) / 2) if gdp else 0.4)
        + (0.15 if graduated else 0)
        + (0.15 if promoted else 0)
        - (0.15 if poor else 0)
        + rng.random() * 0.3
    )
    rich = wealth >= 0.55
    family = family_words(kids, grandkids)
    if rich:
        add(old_age, "old", "🏡", "Legacy unlocked",
            f"You're {old_age} now, rocking on the porch of the home you built. Comfortable, proud, "
            f"and leaving a legacy for {family}.", True, rich=True, kids=kids, grandkids=grandkids)
    else:
        add(old_age, "old", "🌅", "A simple, full life",
            f"You're {old_age} now. Money was always tight, but your home is full of laughter, stories "
            f"and {family}.", None, rich=False, kids=kids, grandkids=grandkids)

    events.sort(key=lambda e: e["age"])
    usa = BY_CODE.get("USA")
    return {
        "seed": seed,
        "sex": sex,
        "country": {k: c.get(k) for k in COUNTRY_KEYS},
        "birth_chance_percent": round(c["births_per_year"] / TOTAL_BIRTHS * 100, 3),
        "events": events,
        "summary": {"kids": kids, "grandkids": grandkids, "rejections": rejections, "married": married,
                    "rich": rich, "old_age": old_age, "salary": round(salary) if salary else None},
        "stats": stats(c),
        "compare": {"name": usa["name"], "stats": stats(usa)} if usa else None,
    }
