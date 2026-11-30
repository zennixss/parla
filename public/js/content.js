// Learning content for v0.1. American spelling is the default.
// Levels follow CEFR bands (A1–C2). Word lists are curated for spelling difficulty
// at each band; see docs/CONTENT.md for sources and rules for adding words.
//
// Word entry: [word, commonMistakes?, contextSentence?]
// A context sentence uses "___" where the word goes; it is read aloud in dictation
// for words that sound like other words (piece/peace, quiet/quite…).

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const LEVEL_INFO = {
  A1: { name: "Starter", ielts: "under 3.0", toefl: "1", about: "Everyday basics: family, home, days, simple verbs." },
  A2: { name: "Elementary", ielts: "3.0–3.5", toefl: "2", about: "Daily life words with silent letters and tricky vowels." },
  B1: { name: "Intermediate", ielts: "4.0–5.0", toefl: "3", about: "The words adults misspell most at work: definitely, separate, receive." },
  B2: { name: "Upper intermediate", ielts: "5.5–6.5", toefl: "4", about: "Double letters and hidden sounds: accommodate, rhythm, occurrence." },
  C1: { name: "Advanced", ielts: "7.0–8.0", toefl: "5", about: "Professional and literary words: supersede, liaison, perseverance." },
  C2: { name: "Proficient", ielts: "8.5–9.0", toefl: "6", about: "Rare and borrowed words: silhouette, rendezvous, ophthalmologist." },
};

export const WORDS = {
  A1: [
    ["because", ["becuase", "becaus", "beacause"]], ["friend", ["freind", "frend"]],
    ["beautiful", ["beatiful", "beautifull", "beutiful"]], ["family", ["familly", "famliy"]],
    ["school", ["shool", "scool"]], ["people", ["poeple", "peopel"]], ["water", ["watter", "watr"]],
    ["color", ["colr", "coller"]], ["house", ["hous", "howse"]], ["mother", ["mothr", "muther"]],
    ["brother", ["brothr", "bruther"]], ["morning", ["mornin", "morening"]], ["evening", ["evenning", "evning"]],
    ["little", ["litle", "littel"]], ["yellow", ["yelow", "yellw"]], ["orange", ["orang", "ornage"]],
    ["number", ["numbr", "nuber"]], ["again", ["agian", "agen"]],
    ["which", ["wich", "whitch"], "___ bus goes to the airport?"],
    ["where", ["were", "wher"], "___ do you live?"], ["write", ["wright", "rite"], "Please ___ your name here."],
    ["know", ["no", "kow"], "I ___ the answer."], ["buy", ["by", "bye"], "I want to ___ a new phone."],
    ["week", ["weak", "wek"], "I work five days a ___."], ["listen", ["lisen", "listin"]],
  ],
  A2: [
    ["favorite", ["favrite", "favorit", "favourit"]], ["believe", ["beleive", "belive"]],
    ["different", ["diffrent", "diferent"]], ["address", ["adress", "addres"]],
    ["tomorrow", ["tommorow", "tomorow", "tommorrow"]], ["February", ["Febuary", "Febrary"]],
    ["business", ["buisness", "busness", "bussiness"]], ["Wednesday", ["Wensday", "Wednsday"]],
    ["Saturday", ["Saterday", "Satuday"]], ["interesting", ["intresting", "interisting"]],
    ["restaurant", ["restaraunt", "resturant", "restuarant"]], ["minute", ["minit", "minut"]],
    ["piece", ["peice", "peace"], "Can I have a ___ of cake?"], ["library", ["libary", "librery"]],
    ["until", ["untill", "untl"]], ["beginning", ["begining", "beggining"]],
    ["quiet", ["quite", "queit"], "Please be ___ in the library."], ["quite", ["quiet", "qite"], "The movie was ___ good."],
    ["chocolate", ["choclate", "chocolat"]], ["vegetable", ["vegtable", "vegetible"]],
    ["breakfast", ["brekfast", "breakfest"]], ["answer", ["anser", "answr"]], ["island", ["iland", "islend"]],
    ["often", ["offen", "oftin"]], ["through", ["threw", "thru", "throgh"], "We drove ___ the tunnel."],
    ["thought", ["thougt", "thot"]], ["neighbor", ["nieghbor", "neighbour"]],
  ],
  B1: [
    ["definitely", ["definately", "definitly", "defiantly"]], ["separate", ["seperate", "seprate"]],
    ["necessary", ["neccessary", "necesary", "neccesary"]], ["receive", ["recieve", "receeve"]],
    ["government", ["goverment", "govermant"]], ["environment", ["enviroment", "envirnment"]],
    ["calendar", ["calender", "calandar"]], ["opportunity", ["oppurtunity", "oportunity"]],
    ["occasion", ["ocassion", "occassion"]], ["recommend", ["reccomend", "recomend", "reccommend"]],
    ["embarrass", ["embarass", "embaress"]], ["disappear", ["dissapear", "disapear"]],
    ["achieve", ["acheive", "achive"]], ["argument", ["arguement", "argumant"]],
    ["success", ["sucess", "succes"]], ["surprise", ["suprise", "surprize"]],
    ["knowledge", ["knowlege", "knowladge"]], ["foreign", ["foriegn", "forein"]], ["weird", ["wierd", "weerd"]],
    ["truly", ["truely", "truley"]], ["grateful", ["greatful", "gratefull"]], ["schedule", ["schedual", "shedule"]],
    ["experience", ["experiance", "expirience"]], ["apparent", ["apparant", "aparent"]],
    ["behavior", ["behaviour", "behavor"]], ["immediately", ["immediatly", "imediately"]],
    ["probably", ["probly", "probaly"]], ["familiar", ["familar", "famillar"]],
    ["especially", ["especialy", "expecially"]], ["sincerely", ["sincerly", "sincerelly"]],
  ],
  B2: [
    ["accommodate", ["accomodate", "acommodate"]], ["occurred", ["occured", "ocurred"]],
    ["conscious", ["concious", "consious"], "She was ___ during the operation."],
    ["conscience", ["concience", "consience"], "My ___ told me to apologize."],
    ["privilege", ["priviledge", "privelege"]], ["rhythm", ["rythm", "rhythem"]],
    ["guarantee", ["garantee", "guarentee"]], ["maintenance", ["maintainance", "maintenence"]],
    ["pronunciation", ["pronounciation", "pronunciaton"]], ["questionnaire", ["questionaire", "questionnair"]],
    ["committee", ["commitee", "comittee"]], ["independent", ["independant", "indipendent"]],
    ["existence", ["existance", "existense"]], ["harass", ["harrass", "haras"]],
    ["millennium", ["millenium", "milennium"]], ["noticeable", ["noticable", "noticeble"]],
    ["occurrence", ["occurence", "occurance"]], ["persistent", ["persistant", "persisent"]],
    ["possession", ["posession", "possesion"]], ["publicly", ["publically", "publicaly"]],
    ["referred", ["refered", "reffered"]], ["relevant", ["relevent", "revelant"]],
    ["resistance", ["resistence", "resistanse"]], ["threshold", ["threshhold", "treshold"]],
    ["vacuum", ["vaccum", "vacume"]], ["acquire", ["aquire", "acquier"]], ["colleague", ["collegue", "colleage"]],
    ["convenient", ["convienient", "convinient"]], ["bureaucracy", ["beaurocracy", "bureacracy"]],
  ],
  C1: [
    ["entrepreneur", ["entrepeneur", "enterpreneur"]], ["conscientious", ["consciencious", "conscientous"]],
    ["idiosyncrasy", ["idiosyncracy", "ideosyncrasy"]], ["liaison", ["liason", "liasion"]],
    ["maneuver", ["manuever", "manouver"]], ["mischievous", ["mischievious", "mischevious"]],
    ["perseverance", ["perseverence", "perserverance"]], ["playwright", ["playwrite", "playright"]],
    ["precede", ["preceed", "presede"], "A short speech will ___ the dinner."], ["supersede", ["supercede", "superseed"]],
    ["inoculate", ["innoculate", "inocculate"]], ["sacrilegious", ["sacreligious", "sacrilegous"]],
    ["pharaoh", ["pharoah", "pharoh"]], ["minuscule", ["miniscule", "minisucle"]],
    ["dilemma", ["dilemna", "dillema"]], ["embarrassment", ["embarassment", "embarrasment"]],
    ["exhilarate", ["exhilerate", "exilarate"]], ["hierarchy", ["heirarchy", "hierachy"]],
    ["hypocrisy", ["hypocracy", "hipocrisy"]], ["indispensable", ["indispensible", "indespensable"]],
    ["irresistible", ["irresistable", "iresistible"]], ["miniature", ["miniture", "minature"]],
    ["parliament", ["parliment", "parlament"]], ["pastime", ["pasttime", "pastim"]],
    ["connoisseur", ["connoiseur", "conoisseur"]], ["camaraderie", ["comraderie", "camradery"]],
    ["acquiesce", ["aquiesce", "acquiese"]],
  ],
  C2: [
    ["hemorrhage", ["hemorrage", "hemmorhage"]], ["ophthalmologist", ["opthalmologist", "ophtalmologist"]],
    ["silhouette", ["silhouete", "silouette"]], ["surveillance", ["surveilance", "survellance"]],
    ["fluorescent", ["flourescent", "florescent"]], ["bourgeois", ["bourgois", "burgeois"]],
    ["onomatopoeia", ["onomatopeia", "onomatopoea"]], ["rendezvous", ["rendevous", "rendezvou"]],
    ["guerrilla", ["guerilla", "gurrilla"]], ["mnemonic", ["nemonic", "mneumonic"]],
    ["pharmaceutical", ["pharmacutical", "pharmaceutcal"]], ["renaissance", ["renaisance", "rennaissance"]],
    ["chauffeur", ["chauffer", "chaufeur"]], ["vicissitude", ["vicisitude", "vicissitute"]],
    ["quintessential", ["quintesential", "quintessentual"]], ["chrysanthemum", ["crysanthemum", "chrysanthemem"]],
  ],
};

// Classic mix-ups that cause embarrassing mistakes. a = answer, o = options.
export const CONFUSABLES = [
  { s: "___ going to be late.", o: ["They're", "Their", "There"], a: "They're", why: "They're = they are." },
  { s: "The kids left ___ bags in the car.", o: ["their", "there", "they're"], a: "their", why: "Their shows ownership." },
  { s: "Put the box over ___.", o: ["there", "their", "they're"], a: "there", why: "There is a place." },
  { s: "___ welcome to join us.", o: ["You're", "Your"], a: "You're", why: "You're = you are." },
  { s: "Is this ___ coat?", o: ["your", "you're"], a: "your", why: "Your shows ownership." },
  { s: "___ raining again.", o: ["It's", "Its"], a: "It's", why: "It's = it is." },
  { s: "The dog wagged ___ tail.", o: ["its", "it's"], a: "its", why: "Its (no apostrophe) shows ownership." },
  { s: "She is taller ___ her brother.", o: ["than", "then"], a: "than", why: "Than compares; then is about time." },
  { s: "Finish your work, ___ we can leave.", o: ["then", "than"], a: "then", why: "Then means next or after that." },
  { s: "The new rule will ___ everyone.", o: ["affect", "effect"], a: "affect", why: "Affect is usually the verb." },
  { s: "The medicine had a strong ___.", o: ["effect", "affect"], a: "effect", why: "Effect is usually the noun." },
  { s: "Don't ___ your keys.", o: ["lose", "loose"], a: "lose", why: "Lose = misplace; loose = not tight." },
  { s: "These jeans are too ___.", o: ["loose", "lose"], a: "loose", why: "Loose = not tight." },
  { s: "I ___ your apology.", o: ["accept", "except"], a: "accept", why: "Accept = receive or agree." },
  { s: "Everyone came ___ Tom.", o: ["except", "accept"], a: "except", why: "Except = apart from." },
  { s: "That is ___ expensive.", o: ["too", "to", "two"], a: "too", why: "Too = very or also." },
  { s: "___ phone is ringing?", o: ["Whose", "Who's"], a: "Whose", why: "Whose asks about ownership." },
  { s: "Can I give you some ___?", o: ["advice", "advise"], a: "advice", why: "Advice is the noun." },
  { s: "I ___ you to save money.", o: ["advise", "advice"], a: "advise", why: "Advise is the verb." },
  { s: "I don't know ___ it will rain.", o: ["whether", "weather"], a: "whether", why: "Whether introduces a choice." },
  { s: "Honesty is my main ___.", o: ["principle", "principal"], a: "principle", why: "A principle is a rule or belief." },
  { s: "The school ___ gave a speech.", o: ["principal", "principle"], a: "principal", why: "Principal = head of a school, or main." },
  { s: "Thank you for the kind ___.", o: ["compliment", "complement"], a: "compliment", why: "A compliment is praise." },
  { s: "Take a deep ___.", o: ["breath", "breathe"], a: "breath", why: "Breath is the noun; breathe is the verb." },
  { s: "We had ice cream for ___.", o: ["dessert", "desert"], a: "dessert", why: "Dessert has two s's, like a second helping." },
  { s: "She ___ the team to victory last year.", o: ["led", "lead"], a: "led", why: "Led is the past of lead." },
  { s: "We ___ the museum on the way.", o: ["passed", "past"], a: "passed", why: "Passed is a verb; past is time or position." },
  { s: "Thanks ___!", o: ["a lot", "alot"], a: "a lot", why: "A lot is always two words." },
  { s: "I ___ helped you.", o: ["could have", "could of"], a: "could have", why: "It sounds like 'could of', but it is 'could have'." },
  { s: "I will ___ be there.", o: ["definitely", "defiantly"], a: "definitely", why: "Defiantly means rebelliously." },
];

// US ⇄ UK spelling pairs, grouped by rule. Landmarks and flags are the visual cue.
export const USUK_RULES = [
  { id: "or-our", title: "-or vs -our", tip: "American drops the u.", pairs: [
    ["color", "colour"], ["favorite", "favourite"], ["honor", "honour"], ["neighbor", "neighbour"],
    ["humor", "humour"], ["behavior", "behaviour"], ["labor", "labour"], ["flavor", "flavour"] ] },
  { id: "er-re", title: "-er vs -re", tip: "American ends in -er, British in -re.", pairs: [
    ["center", "centre"], ["theater", "theatre"], ["meter", "metre"], ["fiber", "fibre"], ["liter", "litre"] ] },
  { id: "ize-ise", title: "-ize vs -ise", tip: "American uses z. British usually uses s (Oxford spelling allows z).", pairs: [
    ["organize", "organise"], ["realize", "realise"], ["apologize", "apologise"], ["recognize", "recognise"] ] },
  { id: "yze-yse", title: "-yze vs -yse", tip: "American -yze, British -yse.", pairs: [
    ["analyze", "analyse"], ["paralyze", "paralyse"] ] },
  { id: "l-ll", title: "One l or two", tip: "British doubles the l before -ed, -ing, -er. Watch the exceptions.", pairs: [
    ["traveled", "travelled"], ["canceled", "cancelled"], ["jewelry", "jewellery"], ["enrollment", "enrolment"], ["fulfill", "fulfil"] ] },
  { id: "ense-ence", title: "-se vs -ce", tip: "American -se, British -ce for these nouns.", pairs: [
    ["defense", "defence"], ["offense", "offence"], ["license", "licence"] ] },
  { id: "og-ogue", title: "-og vs -ogue", tip: "American often shortens to -og.", pairs: [
    ["catalog", "catalogue"], ["dialog", "dialogue"] ] },
  { id: "ae-oe", title: "e vs ae / oe", tip: "American simplifies ae and oe to e.", pairs: [
    ["pediatric", "paediatric"], ["maneuver", "manoeuvre"], ["encyclopedia", "encyclopaedia"] ] },
  { id: "misc", title: "One-offs", tip: "No rule; learn them as pairs.", pairs: [
    ["gray", "grey"], ["tire", "tyre"], ["check", "cheque"], ["program", "programme"], ["aluminum", "aluminium"],
    ["mustache", "moustache"], ["pajamas", "pyjamas"], ["plow", "plough"], ["skeptical", "sceptical"],
    ["aging", "ageing"], ["judgment", "judgement"], ["curb", "kerb"] ] },
];

// Future chapters shown as locked on the journey (sets expectations; see docs/ROADMAP.md).
export const FUTURE_CHAPTERS = [
  { title: "Verb tenses", version: "v0.3", about: "Past, present, future and perfect forms, with spelling rules for -ed and -ing." },
  { title: "Everyday speech", version: "v0.4", about: "How Americans and Brits actually talk: apartment or flat, fall or autumn." },
  { title: "Idioms from the movies", version: "v0.5", about: "Learn idioms from short scenes you'll recognize." },
  { title: "Accent coach", version: "v0.6", about: "Say words and sentences in General American or RP and get feedback on intonation." },
];
