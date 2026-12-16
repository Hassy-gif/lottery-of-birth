// Which continent a country is on, and the languages people speak there (most spoken first).
// Each language: [name, speech code for the browser's voices (or null), how Stella says welcome,
//                 a sound-it-out spelling used when the device has no voice for that language].

const ASIA_IN_EUROPE_REGION = new Set(["KZ", "KG", "TJ", "TM", "UZ", "AZ", "GE", "AM"]);
const AFRICA_IN_MIDDLE_EAST_REGION = new Set(["DZ", "EG", "LY", "MA", "TN", "DJ", "MR", "SD"]);
const SOUTH_AMERICA = new Set(["AR", "BO", "BR", "CL", "CO", "EC", "GY", "PY", "PE", "SR", "UY", "VE"]);
const CARIBBEAN = new Set(["AG", "BS", "BB", "CU", "DM", "DO", "GD", "HT", "JM", "KN", "LC", "VC", "TT", "PR", "AW", "CW", "KY", "SX", "TC", "VG", "VI", "MF"]);
const OCEANIA = new Set(["AU", "NZ", "PG", "FJ", "SB", "VU", "WS", "TO", "KI", "FM", "MH", "PW", "NR", "TV", "GU", "MP", "AS", "NC", "PF"]);

export function continentFor(country) {
  const { iso2 = "", region = "" } = country || {};
  if (region.startsWith("Sub-Saharan")) return "Africa";
  if (region.startsWith("South Asia")) return "Asia";
  if (region.startsWith("North America")) return "North America";
  if (region.startsWith("Middle East")) return AFRICA_IN_MIDDLE_EAST_REGION.has(iso2) ? "Africa" : "Asia";
  if (region.startsWith("Europe")) return ASIA_IN_EUROPE_REGION.has(iso2) ? "Asia" : iso2 === "TR" ? "Europe & Asia" : "Europe";
  if (region.startsWith("Latin America")) return SOUTH_AMERICA.has(iso2) ? "South America" : CARIBBEAN.has(iso2) ? "North America (Caribbean)" : "North America (Central America)";
  if (region.startsWith("East Asia")) return OCEANIA.has(iso2) ? "Oceania" : "Asia";
  return "Earth";
}

const L = {
  english: ["English", "en", "Welcome to the world!"],
  spanish: ["Spanish", "es", "¡Hola! ¡Bienvenido al mundo!"],
  portuguese: ["Portuguese", "pt", "Olá! Bem-vindo ao mundo!"],
  french: ["French", "fr", "Bonjour ! Bienvenue au monde !"],
  arabic: ["Arabic", "ar", "مرحبا! أهلاً وسهلاً بك في العالم!", "Mar-ha-ba! Ah-lan wa sah-lan!"],
  swahili: ["Swahili", "sw", "Jambo! Karibu duniani!", "Jahm-boh! Kah-ree-boo doo-nee-ah-nee!"],
  hausa: ["Hausa", "ha", "Sannu da zuwa!", "Sahn-noo dah zoo-wah!"],
  russian: ["Russian", "ru", "Привет! Добро пожаловать в мир!", "Pree-vyet! Dob-roh pah-zhah-lah-vat v meer!"],
  persian: ["Persian", "fa", "سلام! به دنیا خوش آمدی!", "Sah-laam! Beh don-yaa khosh aa-mah-dee!"],
  kurdish: ["Kurdish", "ku", "Bi xêr hatî!", "Bee khair hah-tee!"],
  pashto: ["Pashto", "ps", "ښه راغلاست!", "Kheh rah-ghlahst!"],
  tamil: ["Tamil", "ta", "வணக்கம்! வரவேற்கிறோம்!", "Vah-nuk-kum! Vah-rah-vay-kir-ohm!"],
  mandarin: ["Mandarin Chinese", "zh-CN", "你好！欢迎来到这个世界！", "Nee how! Hwahn-ying lie-dow jay-guh shir-jyeh!"],
  malay: ["Malay", "ms", "Hai! Selamat datang ke dunia!"],
};

// Countries with several big languages, most spoken first.
const COUNTRY_LANGS = {
  GH: [["Twi (Akan)", "ak", "Akwaaba!", "Ah-kwah-bah!"], ["English", "en-GH", "Welcome to the world!"], ["Ghanaian Pidgin", null, "Chale, you don land! Welcome!", "Chah-leh, you don land! Welcome!"], L.hausa, ["Dagbani", null, "Dasiba! Ni maraba!", "Dah-see-bah! Nee mah-rah-bah!"], ["Ewe", "ee", "Woezɔ!", "Woh-eh-zaw!"]],
  NG: [L.hausa, ["Yoruba", "yo", "Ẹ káàbọ̀!", "Eh kah-ah-baw!"], ["Igbo", "ig", "Nnọọ!", "N-naw-aw!"], ["Nigerian Pidgin", null, "How body? Welcome o!", "How bodi? Welcome oh!"], ["English", "en-NG", "Welcome to the world!"]],
  IN: [["Hindi", "hi", "नमस्ते! दुनिया में आपका स्वागत है!", "Nuh-muh-stay! Dun-ee-yah mein aap-kah swah-gut hai!"], ["Bengali", "bn", "স্বাগতম! পৃথিবীতে তোমাকে স্বাগতম!", "Shah-gaw-tom! Prith-ee-bee-tay toh-mah-kay shah-gaw-tom!"], ["Marathi", "mr", "स्वागत आहे!", "Swah-gut aa-hay!"], ["Telugu", "te", "స్వాగతం!", "Swah-gah-tum!"], L.tamil, ["English", "en-IN", "Welcome to the world!"]],
  PK: [["Punjabi", "pa", "جی آیاں نوں!", "Jee aa-yaan noon!"], ["Urdu", "ur", "خوش آمدید! دنیا میں خوش آمدید!", "Khush aam-deed! Dun-yah mein khush aam-deed!"], L.pashto, ["Sindhi", "sd", "ڀلي ڪري آيا!", "Bhah-lee kah-ree aa-yaa!"], ["English", "en-IN", "Welcome to the world!"]],
  BD: [["Bengali", "bn", "স্বাগতম! পৃথিবীতে তোমাকে স্বাগতম!", "Shah-gaw-tom! Prith-ee-bee-tay toh-mah-kay shah-gaw-tom!"]],
  CN: [L.mandarin, ["Cantonese", "zh-HK", "歡迎嚟到呢個世界！", "Foon-ying lai-doh nee-goh sai-gaai!"]],
  ID: [["Indonesian", "id", "Halo! Selamat datang di dunia!"], ["Javanese", "jv", "Sugeng rawuh!", "Soo-gung rah-wooh!"]],
  ET: [["Oromo", "om", "Baga nagaan dhuftan!", "Bah-gah nah-gahn dhoof-tahn!"], ["Amharic", "am", "እንኳን ደህና መጣህ!", "In-kwahn deh-nah meh-tah!"], ["Tigrinya", "ti", "እንቋዕ ብደሓን መጻእካ!", "In-kwah bi-deh-hahn meh-tsah-kah!"]],
  CD: [L.french, ["Lingala", "ln", "Boyei malamu!", "Boh-yay mah-lah-moo!"], L.swahili],
  PH: [["Filipino", "fil", "Kumusta! Maligayang pagdating sa mundo!"], ["Cebuano", "ceb", "Maayong pag-abot!", "Mah-ah-yong pahg-ah-boht!"], ["English", "en-PH", "Welcome to the world!"]],
  EG: [["Egyptian Arabic", "ar-EG", "أهلاً وسهلاً! نورت الدنيا!", "Ah-lan wa sah-lan! Nawwart ed-dunya!"]],
  TZ: [L.swahili, ["English", "en-TZ", "Welcome to the world!"]],
  KE: [L.swahili, ["English", "en-KE", "Welcome to the world!"]],
  UG: [["Luganda", "lg", "Tukwanirizza!", "Too-kwah-nee-ree-zah!"], ["English", "en-UG", "Welcome to the world!"], L.swahili],
  ZA: [["Zulu", "zu", "Sawubona! Siyakwamukela!", "Sah-woo-boh-nah! See-yah-kwah-moo-keh-lah!"], ["Xhosa", "xh", "Molo! Wamkelekile!", "Moh-loh! Wahm-keh-leh-kee-leh!"], ["Afrikaans", "af", "Welkom in die wêreld!", "Vel-kom in dee vair-elt!"], ["English", "en-ZA", "Welcome to the world!"]],
  US: [["English", "en-US", "Welcome to the world!"], L.spanish],
  CA: [["English", "en-CA", "Welcome to the world!"], L.french],
  AF: [["Dari (Persian)", "fa", "خوش آمدید!", "Khosh aa-mah-deed!"], L.pashto],
  IQ: [L.arabic, L.kurdish],
  TR: [["Turkish", "tr", "Merhaba! Dünyaya hoş geldin!"], L.kurdish],
  IR: [L.persian, ["Azerbaijani", "az", "Salam! Dünyaya xoş gəlmisən!"], L.kurdish],
  MG: [["Malagasy", "mg", "Tonga soa!", "Toong soo!"], L.french],
  ML: [["Bambara", "bm", "I ni ce!", "Ee nee cheh!"], L.french],
  SN: [["Wolof", "wo", "Dalal ak jàmm!", "Dah-lahl ahk jahm!"], L.french],
  NE: [L.hausa, L.french],
  CM: [L.french, ["English", "en", "Welcome to the world!"]],
  SO: [["Somali", "so", "Soo dhawoow!", "Soh dhah-woh!"], L.arabic],
  MW: [["Chichewa", "ny", "Takulandirani!", "Tah-koo-lahn-dee-rah-nee!"], ["English", "en", "Welcome to the world!"]],
  ZM: [["Bemba", "bem", "Mwaiseni!", "Mwah-ee-seh-nee!"], ["English", "en-ZA", "Welcome to the world!"]],
  ZW: [["Shona", "sn", "Mauya!", "Mah-oo-yah!"], ["Ndebele", "nd", "Siyalemukela!", "See-yah-leh-moo-keh-lah!"], ["English", "en-ZA", "Welcome to the world!"]],
  RW: [["Kinyarwanda", "rw", "Murakaza neza!", "Moo-rah-kah-zah neh-zah!"], ["English", "en", "Welcome to the world!"], L.french],
  BI: [["Kirundi", "rn", "Kaze neza!", "Kah-zeh neh-zah!"], L.french],
  TG: [L.french, ["Ewe", "ee", "Woezɔ!", "Woh-eh-zaw!"]],
  HT: [["Haitian Creole", "ht", "Byenvini!", "Byen-vee-nee!"], L.french],
  PY: [L.spanish, ["Guaraní", "gn", "Eguahẽ porã!", "Eh-gwah-heh poh-rahn!"]],
  ES: [L.spanish, ["Catalan", "ca", "Benvingut al món!"]],
  MY: [L.malay, L.mandarin, L.tamil],
  SG: [["English", "en-SG", "Welcome to the world!"], L.mandarin, L.malay, L.tamil],
  LK: [["Sinhala", "si", "ආයුබෝවන්!", "Aa-yoo-boh-wan!"], L.tamil],
  BE: [["Dutch", "nl", "Hallo! Welkom op de wereld!"], L.french],
  CH: [["German", "de", "Hallo! Willkommen auf der Welt!"], L.french, ["Italian", "it", "Ciao! Benvenuto al mondo!"]],
  SD: [["Sudanese Arabic", "ar", "مرحبا! أهلاً وسهلاً بك في العالم!", "Mar-ha-ba! Ah-lan wa sah-lan!"]],
  DZ: [L.arabic, ["Kabyle", "kab", "Ansuf yiswen!", "Ahn-soof yees-wen!"], L.french],
  MA: [["Moroccan Arabic", "ar-MA", "مرحبا بيك!", "Mar-ha-ba bik!"], ["Tamazight", "zgh", "Ansuf!", "Ahn-soof!"], L.french],
};

// Countries with one main language
const ONE = {
  es: ["MX", "CO", "AR", "PE", "VE", "CL", "EC", "GT", "CU", "BO", "DO", "HN", "SV", "NI", "CR", "PA", "UY", "GQ", "PR"],
  pt: ["BR", "PT", "AO", "MZ", "GW", "CV", "ST", "TL"],
  fr: ["FR", "CI", "BF", "GN", "BJ", "TD", "CG", "GA", "CF", "DJ", "KM", "LU", "MC"],
  ar: ["SA", "YE", "SY", "TN", "JO", "LY", "LB", "AE", "OM", "KW", "QA", "BH", "MR", "PS"],
  en: ["GB", "IE", "AU", "NZ", "JM", "LR", "SL", "BW", "NA", "SS", "GM", "TT", "BS", "BB", "BZ", "GY", "PG", "FJ", "LS", "SZ"],
  ru: ["RU", "BY", "KG", "TJ"],
};
const ONE_INFO = {
  es: (g) => ["Spanish", "es", `¡Hola! ¡${g ? "Bienvenida" : "Bienvenido"} al mundo!`],
  pt: (g) => ["Portuguese", "pt", `Olá! ${g ? "Bem-vinda" : "Bem-vindo"} ao mundo!`],
  fr: () => L.french,
  ar: () => L.arabic,
  en: () => L.english,
  ru: () => L.russian,
};
const SINGLE = {
  DE: ["German", "de", "Hallo! Willkommen auf der Welt!"], AT: ["German", "de", "Hallo! Willkommen auf der Welt!"],
  IT: ["Italian", "it", "Ciao! Benvenuto al mondo!"], NL: ["Dutch", "nl", "Hallo! Welkom op de wereld!"],
  UA: ["Ukrainian", "uk", "Привіт! Ласкаво просимо у світ!", "Pree-veet! Lahs-kah-voh proh-see-moh oo sveet!"], PL: ["Polish", "pl", "Cześć! Witaj na świecie!"],
  JP: ["Japanese", "ja", "こんにちは！ようこそ、この世界へ！", "Kon-nee-chee-wah! Yoh-koh-soh, koh-noh seh-kai eh!"], KR: ["Korean", "ko", "안녕! 세상에 온 걸 환영해!", "Ahn-nyong! Seh-sahng-eh ohn gul hwahn-yong-heh!"],
  KP: ["Korean", "ko", "안녕! 세상에 온 걸 환영해!", "Ahn-nyong! Seh-sahng-eh ohn gul hwahn-yong-heh!"], VN: ["Vietnamese", "vi", "Xin chào! Chào mừng con đến với thế giới!"],
  TH: ["Thai", "th", "สวัสดีจ้ะ! ยินดีต้อนรับสู่โลก!", "Sah-wah-dee jah! Yin-dee tawn-rahp soo lohk!"], MM: ["Burmese", "my", "မင်္ဂလာပါ!", "Min-gah-lah-bah!"], KH: ["Khmer", "km", "សូមស្វាគមន៍!", "Soam svah-kum!"],
  LA: ["Lao", "lo", "ຍິນດີຕ້ອນຮັບ!", "Nyin-dee tawn-hap!"], NP: ["Nepali", "ne", "नमस्ते! संसारमा स्वागत छ!", "Nuh-muh-stay! Sun-saar-maa swah-gut chha!"], IL: ["Hebrew", "he", "שלום! ברוך הבא לעולם!", "Shah-lohm! Bah-rookh hah-bah lah-oh-lahm!"],
  GR: ["Greek", "el", "Γεια σου! Καλώς ήρθες στον κόσμο!", "Yah soo! Kah-lohs eer-thes ston koz-moh!"], CY: ["Greek", "el", "Γεια σου! Καλώς ήρθες στον κόσμο!", "Yah soo! Kah-lohs eer-thes ston koz-moh!"],
  SE: ["Swedish", "sv", "Hej! Välkommen till världen!"], NO: ["Norwegian", "nb", "Hei! Velkommen til verden!"],
  DK: ["Danish", "da", "Hej! Velkommen til verden!"], FI: ["Finnish", "fi", "Hei! Tervetuloa maailmaan!"],
  CZ: ["Czech", "cs", "Ahoj! Vítej na světě!"], SK: ["Slovak", "sk", "Ahoj! Vitaj na svete!"],
  RO: ["Romanian", "ro", "Bună! Bine ai venit pe lume!"], MD: ["Romanian", "ro", "Bună! Bine ai venit pe lume!"],
  HU: ["Hungarian", "hu", "Szia! Üdvözlünk a világon!"], BG: ["Bulgarian", "bg", "Здравей! Добре дошъл на света!", "Zdrah-vey! Dob-reh doh-shul nah sveh-tah!"],
  RS: ["Serbian", "sr", "Здраво! Добродошли на свет!", "Zdrah-voh! Doh-broh-dosh-lee nah svet!"], HR: ["Croatian", "hr", "Bok! Dobrodošli na svijet!"],
  UZ: ["Uzbek", "uz", "Salom! Dunyoga xush kelibsiz!"], AZ: ["Azerbaijani", "az", "Salam! Dünyaya xoş gəlmisən!"],
  KZ: ["Kazakh", "kk", "Сәлем! Әлемге қош келдің!", "Sah-lem! Ah-lem-geh kosh kel-ding!"], MN: ["Mongolian", "mn", "Сайн уу! Тавтай морил!", "Sine oo! Tav-tie mo-reel!"],
  GE: ["Georgian", "ka", "გამარჯობა! კეთილი იყოს შენი მობრძანება!", "Gah-mar-joh-bah!"], AM: ["Armenian", "hy", "Բարև! Բարի գալուստ աշխարհ!", "Bah-rev! Bah-ree gah-loost ash-kharh!"],
};

export function languagesFor(country, sex) {
  const iso2 = country?.iso2 || "";
  const girl = sex === "girl";
  let list = COUNTRY_LANGS[iso2];
  if (!list && SINGLE[iso2]) list = [SINGLE[iso2]];
  if (!list) {
    const code = Object.keys(ONE).find((k) => ONE[k].includes(iso2));
    list = [code ? ONE_INFO[code](girl) : L.english];
  }
  return list.map(([name, tts, greeting, say]) => ({
    name,
    tts,
    say, // how an English voice should sound it out, for languages without their own computer voice
    // Spanish and Portuguese welcomes depend on whether the baby is a girl or a boy
    greeting: tts === "es" ? ONE_INFO.es(girl)[2] : tts === "pt" ? ONE_INFO.pt(girl)[2] : greeting,
  }));
}
