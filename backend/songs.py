"""Finds a popular song from the country you were born in, to play while you live your life there.

We never store or send song files ourselves. We ask Deezer's free public API for a track and
return Deezer's official 30-second preview link, which the browser plays straight from Deezer
(with a credit and a link back to Deezer).

How a song is picked, best first:
1. A random artist from that country (from the list below), then a random one of their 10 most
   popular tracks, so the same country gives different songs.
2. Deezer's "Top <country>" chart playlist: the songs most played in that country right now.
3. Only if both fail: a famous artist from the same region.
"""
import random

import requests

DEEZER = "https://api.deezer.com"

# Well-known artists from each country.
ARTISTS = {
    # ---------- Africa ----------
    "GH": ["Sarkodie", "Black Sherif", "Lasmid", "Stonebwoy", "King Promise", "Shatta Wale", "Kuami Eugene", "KiDi", "Gyakie", "Kwesi Arthur"],
    "NG": ["Burna Boy", "Wizkid", "Davido", "Rema", "Asake", "Tems", "Ayra Starr", "Olamide", "Fireboy DML", "Omah Lay"],
    "KE": ["Sauti Sol", "Bien", "Nyashinski", "Otile Brown", "Nviiri the Storyteller"],
    "TZ": ["Diamond Platnumz", "Harmonize", "Zuchu", "Rayvanny", "Mbosso", "Ali Kiba"],
    "UG": ["Eddy Kenzo", "Azawi", "Sheebah", "Bebe Cool", "Jose Chameleone"],
    "ZA": ["Tyla", "Master KG", "Black Coffee", "Kabza De Small", "DJ Maphorisa", "Nasty C", "Makhadzi"],
    "CD": ["Fally Ipupa", "Koffi Olomide", "Innoss'B", "Ferre Gola", "Gaz Mawete"],
    "CG": ["Roga Roga", "Extra Musica"],
    "CI": ["Magic System", "Didi B", "Josey", "DJ Arafat", "Serge Beynaud"],
    "CM": ["Tenor", "Locko", "Charlotte Dipanda", "Salatiel", "Mr Leo"],
    "SN": ["Youssou N'Dour", "Wally Seck", "Dip Doundou Guiss", "Akon"],
    "ML": ["Salif Keita", "Amadou & Mariam", "Oumou Sangaré", "Toumani Diabaté", "Sidiki Diabaté"],
    "BF": ["Floby", "Smarty"],
    "BJ": ["Angélique Kidjo", "Zeynab"],
    "TG": ["Toofan", "Santrinos Raphael"],
    "GN": ["Mory Kanté", "Azaya"],
    "NE": ["Mdou Moctar", "Bombino"],
    "ET": ["Teddy Afro", "Aster Aweke", "Mahmoud Ahmed", "Rophnan"],
    "SO": ["K'naan", "Aar Maanta"],
    "SD": ["Mohammed Wardi"],
    "AO": ["Anselmo Ralph", "C4 Pedro", "Yola Semedo", "Pérola"],
    "MZ": ["Mr. Bow", "Ziqo", "Lizha James"],
    "ZW": ["Jah Prayzah", "Winky D", "Oliver Mtukudzi"],
    "ZM": ["Yo Maps", "Macky 2", "Chef 187"],
    "MW": ["Lucius Banda", "Tay Grin"],
    "RW": ["Meddy", "Bruce Melodie", "The Ben", "Israel Mbonyi"],
    "BI": ["Khadja Nin"],
    "CV": ["Cesária Évora", "Mayra Andrade"],
    "MG": ["Wawa", "Mahaleo"],
    "MU": ["Kaya"],
    "NA": ["The Dogg"],
    "BW": ["Vee Mampeezy"],
    "SL": ["Emmerson"],
    "LR": ["Christoph the Change"],
    "GA": ["Shan'L"],
    "EG": ["Amr Diab", "Wegz", "Mohamed Ramadan", "Tamer Hosny", "Mohamed Mounir", "Umm Kulthum"],
    "MA": ["Saad Lamjarred", "ElGrandeToto", "Hatim Ammor", "Douzi"],
    "DZ": ["Khaled", "Soolking", "Cheb Mami", "Souad Massi"],
    "TN": ["Balti", "Saber Rebaï"],
    # ---------- Middle East ----------
    "SA": ["Mohammed Abdu", "Rashed Al-Majed", "Abdul Majeed Abdullah"],
    "AE": ["Hussain Al Jassmi", "Ahlam"],
    "IQ": ["Kadim Al Sahir", "Majid Al Mohandis"],
    "LB": ["Fairuz", "Nancy Ajram", "Elissa", "Wael Kfoury"],
    "SY": ["George Wassouf", "Assala Nasri"],
    "JO": ["Omar Al Abdallat"],
    "PS": ["Mohammed Assaf"],
    "YE": ["Abu Bakr Salem"],
    "KW": ["Nabeel Shuail"],
    "IR": ["Googoosh", "Mohsen Yeganeh", "Ebi", "Mohsen Chavoshi"],
    "TR": ["Tarkan", "Sezen Aksu", "Sertab Erener", "Mabel Matiz", "Hadise"],
    "IL": ["Omer Adam", "Noa Kirel", "Netta", "Eden Golan"],
    "AF": ["Aryana Sayeed", "Ahmad Zahir"],
    # ---------- South Asia ----------
    "IN": ["Arijit Singh", "Shreya Ghoshal", "A.R. Rahman", "Diljit Dosanjh", "Badshah", "Sonu Nigam", "Anirudh Ravichander", "Pritam"],
    "PK": ["Atif Aslam", "Nusrat Fateh Ali Khan", "Ali Sethi", "Abida Parveen", "Rahat Fateh Ali Khan", "Talha Anjum"],
    "BD": ["Habib Wahid", "Runa Laila", "Tahsan"],
    "LK": ["Yohani", "Bathiya & Santhush"],
    "NP": ["Sajjan Raj Vaidya", "Bipul Chettri", "Neetesh Jung Kunwar"],
    # ---------- East Asia & Pacific ----------
    "CN": ["Jay Chou", "G.E.M.", "Faye Wong", "JJ Lin", "Jackson Wang", "Hua Chenyu"],
    "HK": ["Eason Chan", "Leslie Cheung", "Jacky Cheung"],
    "JP": ["YOASOBI", "Kenshi Yonezu", "Hikaru Utada", "Official HIGE DANdism", "Ado", "King Gnu"],
    "KR": ["BTS", "BLACKPINK", "IU", "NewJeans", "TWICE", "Stray Kids", "PSY"],
    "ID": ["Tulus", "Raisa", "Mahalini", "Rich Brian", "NIKI", "Isyana Sarasvati"],
    "PH": ["Ben&Ben", "SB19", "Moira Dela Torre", "BINI", "Zack Tabudlo"],
    "VN": ["Sơn Tùng M-TP", "Hoàng Thùy Linh", "Đen", "Mỹ Tâm"],
    "TH": ["Bodyslam", "Palmy", "Three Man Down"],
    "MY": ["Siti Nurhaliza", "Yuna", "Zee Avi"],
    "SG": ["JJ Lin", "Stefanie Sun", "Tanya Chua"],
    "KH": ["Sinn Sisamouth", "VannDa"],
    "MN": ["The HU"],
    "MM": ["Lay Phyu"],
    "AU": ["Sia", "Tones and I", "The Kid LAROI", "Kylie Minogue", "Troye Sivan", "Vance Joy"],
    "NZ": ["Lorde", "BENEE", "Six60", "Crowded House"],
    "FJ": ["Laisa Vulakoro"],
    "PG": ["O-shen"],
    # ---------- Europe & Central Asia ----------
    "GB": ["Ed Sheeran", "Adele", "Dua Lipa", "Harry Styles", "Coldplay", "The Beatles", "Stormzy", "Sam Smith"],
    "IE": ["Hozier", "U2", "Niall Horan", "The Cranberries", "Dermot Kennedy"],
    "FR": ["Aya Nakamura", "Indila", "Édith Piaf", "Daft Punk", "David Guetta", "Christine and the Queens", "Gims"],
    "BE": ["Stromae", "Angèle", "Lost Frequencies"],
    "DE": ["Apache 207", "Helene Fischer", "Rammstein", "Kraftwerk", "Nena", "Robin Schulz"],
    "AT": ["Falco", "Parov Stelar"],
    "CH": ["DJ BoBo", "Stephan Eicher"],
    "NL": ["Martin Garrix", "Tiësto", "Armin van Buuren", "Duncan Laurence"],
    "LU": ["Tali"],
    "ES": ["Rosalía", "Enrique Iglesias", "Quevedo", "Alejandro Sanz", "Pablo Alborán", "Aitana"],
    "PT": ["Salvador Sobral", "Amália Rodrigues", "Mariza", "Dino D'Santiago"],
    "IT": ["Måneskin", "Laura Pausini", "Eros Ramazzotti", "Andrea Bocelli", "Mahmood", "Annalisa"],
    "SE": ["ABBA", "Avicii", "Zara Larsson", "Tove Lo", "Loreen", "Swedish House Mafia"],
    "NO": ["Kygo", "a-ha", "Sigrid", "Alan Walker", "Aurora"],
    "DK": ["Lukas Graham", "MØ", "Aqua", "Christopher"],
    "FI": ["Käärijä", "Nightwish", "Darude", "HIM"],
    "IS": ["Björk", "Of Monsters and Men", "Sigur Rós", "Laufey"],
    "PL": ["Dawid Podsiadło", "sanah", "Margaret", "Daria Zawiałow"],
    "CZ": ["Ewa Farna", "Karel Gott"],
    "SK": ["Kristina"],
    "HU": ["Azahriah", "Halott Pénz"],
    "RO": ["INNA", "Alexandra Stan", "Edward Maya", "Smiley"],
    "MD": ["O-Zone", "SunStroke Project"],
    "BG": ["Andrea", "Azis"],
    "GR": ["Helena Paparizou", "Sakis Rouvas", "Eleni Foureira"],
    "CY": ["Anna Vissi"],
    "MT": ["Ira Losco"],
    "HR": ["Severina", "Baby Lasagna"],
    "RS": ["Ceca", "Marija Šerifović"],
    "BA": ["Dino Merlin"],
    "SI": ["Joker Out"],
    "AL": ["Elvana Gjata", "Noizy"],
    "XK": ["Era Istrefi", "Rita Ora"],
    "MK": ["Tose Proeski"],
    "ME": ["Sergej Ćetković"],
    "UA": ["Okean Elzy", "Go_A", "Jamala", "Kalush Orchestra", "Jerry Heil"],
    "RU": ["Zivert", "t.A.T.u.", "Little Big", "Polina Gagarina"],
    "BY": ["Max Korzh"],
    "LT": ["Silvester Belt"],
    "LV": ["Brainstorm"],
    "EE": ["Tommy Cash", "Kerli"],
    "KZ": ["Dimash Qudaibergen", "Imanbek", "Ninety One"],
    "UZ": ["Shahzoda", "Yulduz Usmonova"],
    "AZ": ["Aysel"],
    "GE": ["Nina Sublatti"],
    "AM": ["Sirusho", "Rosa Linn"],
    # ---------- Americas ----------
    "US": ["Taylor Swift", "Beyoncé", "Billie Eilish", "Bruno Mars", "Kendrick Lamar", "Olivia Rodrigo", "SZA", "Michael Jackson"],
    "CA": ["The Weeknd", "Justin Bieber", "Drake", "Celine Dion", "Shawn Mendes", "Alessia Cara"],
    "MX": ["Peso Pluma", "Luis Miguel", "Natalia Lafourcade", "Carin León", "Maná", "Christian Nodal"],
    "GT": ["Ricardo Arjona"],
    "SV": ["Álvaro Torres"],
    "HN": ["Polache"],
    "NI": ["Luis Enrique"],
    "CR": ["Debi Nova"],
    "PA": ["Sech", "Rubén Blades", "Boza", "Joey Montana"],
    "CU": ["Celia Cruz", "Gente de Zona", "Buena Vista Social Club", "Camila Cabello"],
    "DO": ["Juan Luis Guerra", "Romeo Santos", "El Alfa", "Natti Natasha"],
    "PR": ["Bad Bunny", "Daddy Yankee", "Ozuna", "Ricky Martin", "Rauw Alejandro"],
    "HT": ["Wyclef Jean", "T-Vice", "Carimi"],
    "JM": ["Bob Marley & The Wailers", "Sean Paul", "Shenseea", "Shaggy", "Vybz Kartel", "Popcaan"],
    "TT": ["Machel Montano", "Nicki Minaj"],
    "BB": ["Rihanna"],
    "BS": ["Baha Men"],
    "CO": ["Shakira", "KAROL G", "J Balvin", "Feid", "Maluma", "Carlos Vives"],
    "VE": ["Danny Ocean", "Oscar D'León", "Chino & Nacho"],
    "EC": ["Julio Jaramillo", "Mirella Cesa"],
    "PE": ["Eva Ayllón", "Gian Marco", "Susana Baca"],
    "BO": ["Los Kjarkas"],
    "BR": ["Anitta", "Ludmilla", "Marília Mendonça", "Jorge & Mateus", "Gilberto Gil", "Caetano Veloso", "Pabllo Vittar"],
    "PY": ["Berta Rojas"],
    "UY": ["Jorge Drexler", "Natalia Oreiro"],
    "AR": ["Bizarrap", "TINI", "Duki", "Nicki Nicole", "María Becerra", "Soda Stereo"],
    "CL": ["Mon Laferte", "Paloma Mami", "Los Bunkers"],
}

# Last resort only: when Deezer has nothing for a country, a famous artist from its region.
REGION_ARTISTS = {
    "Sub-Saharan Africa": ["Burna Boy", "Fally Ipupa", "Diamond Platnumz", "Tyla", "Sarkodie"],
    "South Asia": ["Arijit Singh", "Atif Aslam"],
    "East Asia & Pacific": ["BLACKPINK", "Jay Chou", "Ben&Ben"],
    "Middle East": ["Amr Diab", "Fairuz", "Nancy Ajram"],
    "Latin America & Caribbean": ["Shakira", "Bad Bunny", "Celia Cruz"],
    "Europe & Central Asia": ["ABBA", "Dua Lipa", "Stromae"],
    "North America": ["Taylor Swift", "The Weeknd"],
}

_artist_ids = {}  # artist name -> Deezer artist ID (IDs never change; preview links do)
_chart_ids = {}  # country name -> Deezer "Top <country>" playlist ID


def _clean(name):
    return "".join(ch for ch in name.lower() if ch.isalnum())


def _get(path, **params):
    r = requests.get(f"{DEEZER}{path}", params=params, timeout=5)
    r.raise_for_status()
    data = r.json()
    if isinstance(data, dict) and "error" in data:  # Deezer reports problems inside a normal-looking response
        raise ValueError(data["error"])
    return data


def _as_song(t, kind):
    return {
        "title": t["title"],
        "artist": t["artist"]["name"],
        "preview": t["preview"],
        "cover": t.get("album", {}).get("cover_medium"),
        "link": t.get("link"),
        "source": "Deezer",
        "kind": kind,  # "artist" = by an artist from the country, "chart" = top song there, "region" = nearby
    }


def _pick(tracks):
    """A random track with a preview, preferring clean lyrics."""
    tracks = [t for t in tracks if t.get("preview")]
    clean_tracks = [t for t in tracks if not t.get("explicit_lyrics")]
    pool = clean_tracks or tracks
    return random.choice(pool) if pool else None


def _artist_song(artist, kind):
    """A random song from the artist's 10 most popular tracks (only tracks where they're the main artist)."""
    if artist not in _artist_ids:
        found = _get("/search/artist", q=artist, limit=10).get("data", [])
        matches = [a for a in found if _clean(a.get("name", "")) == _clean(artist)]
        # Many artists share a name; the real one usually has by far the most fans
        best = max(matches, key=lambda a: a.get("nb_fan", 0), default=None)
        _artist_ids[artist] = best["id"] if best else None
    artist_id = _artist_ids[artist]
    if not artist_id:
        return None
    top = _get(f"/artist/{artist_id}/top", limit=10).get("data", [])
    track = _pick([t for t in top if t.get("artist", {}).get("id") == artist_id])
    return _as_song(track, kind) if track else None


def _chart_song(country_name):
    """A random song from Deezer's 'Top <country>' chart playlist, if Deezer has one for this country."""
    if country_name not in _chart_ids:
        wanted = _clean(f"Top {country_name}")
        found = _get("/search/playlist", q=f"Top {country_name}", limit=15).get("data", [])
        exact = [p for p in found if _clean(p.get("title", "")) == wanted]
        # Prefer Deezer's own chart playlist over fan-made ones with the same name
        match = next((p for p in exact if "deezer" in p.get("user", {}).get("name", "").lower()), exact[0] if exact else None)
        _chart_ids[country_name] = match["id"] if match else None
    if not _chart_ids[country_name]:
        return None
    track = _pick(_get(f"/playlist/{_chart_ids[country_name]}/tracks", limit=50).get("data", []))
    return _as_song(track, "chart") if track else None


def song_for(iso2, country_name="", region=""):
    """A song from this country, or None if Deezer can't be reached."""
    attempts = [("artist", a) for a in random.sample(ARTISTS.get(iso2, []), min(3, len(ARTISTS.get(iso2, []))))]
    attempts.append(("chart", country_name.split(",")[0].strip()))
    region_list = next((v for k, v in REGION_ARTISTS.items() if region.startswith(k)), [])
    attempts += [("region", a) for a in random.sample(region_list, min(2, len(region_list)))]
    for kind, value in attempts:
        try:
            song = _chart_song(value) if kind == "chart" else _artist_song(value, kind)
        except (requests.RequestException, ValueError, KeyError, TypeError):
            continue
        if song:
            return song
    return None
