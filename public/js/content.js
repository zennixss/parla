// Learning content for v0.1. American spelling is the default.
// Levels follow CEFR bands (A1–C2). Word lists are curated for spelling difficulty
// at each band; see docs/CONTENT.md for sources and rules for adding words.
//

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const LEVEL_INFO = {
  A1: { name: "Starter", ielts: "under 3.0", toefl: "1", about: "Everyday basics: family, home, days, simple verbs." },
  A2: { name: "Elementary", ielts: "3.0–3.5", toefl: "2", about: "Daily life words with silent letters and tricky vowels." },
  B1: { name: "Intermediate", ielts: "4.0–5.0", toefl: "3", about: "The words adults misspell most at work: definitely, separate, receive." },
  B2: { name: "Upper intermediate", ielts: "5.5–6.5", toefl: "4", about: "Double letters and hidden sounds: accommodate, rhythm, occurrence." },
  C1: { name: "Advanced", ielts: "7.0–8.0", toefl: "5", about: "Professional and literary words: supersede, liaison, perseverance." },
  C2: { name: "Proficient", ielts: "8.5–9.0", toefl: "6", about: "Rare and borrowed words: silhouette, rendezvous, ophthalmologist." },
};

import A1 from "./words/a1.js";
import A2 from "./words/a2.js";
import B1 from "./words/b1.js";
import B2 from "./words/b2.js";
import C1 from "./words/c1.js";
import C2 from "./words/c2.js";

// Word entry: { word, def, ex, miss[] }. Source files: public/js/words/*.js (validated by scripts/check-words.mjs).
const parse = (src) => src.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
  const [word, def, ex, miss = ""] = l.split("|");
  return { word, def, ex, miss: miss ? miss.split(",") : [] };
});
export const WORDS = { A1: parse(A1), A2: parse(A2), B1: parse(B1), B2: parse(B2), C1: parse(C1), C2: parse(C2) };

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
