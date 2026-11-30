// Spelling-rule lessons (F-022). American spelling.
// Each lesson: rule text, worked examples, exceptions, and practice items [prompt, answer].
export const RULES = [
  {
    id: "ie-ei", title: "ie or ei", level: "A2",
    rule: "Use i before e, except after c, when the sound is \"ee\". After c, or when the sound is \"ay\", use ei.",
    examples: [["believe", "i before e"], ["piece", "i before e"], ["receive", "after c"], ["ceiling", "after c"], ["eight", "\"ay\" sound"], ["neighbor", "\"ay\" sound"]],
    exceptions: ["weird", "seize", "either", "neither", "foreign", "height", "science", "their"],
    items: [["bel _ _ ve", "believe"], ["p _ _ ce", "piece"], ["rec _ _ ve", "receive"], ["c _ _ ling", "ceiling"], ["dec _ _ ve", "deceive"], ["f _ _ ld", "field"], ["ach _ _ ve", "achieve"], ["w _ _ ght", "weight"], ["n _ _ ghbor", "neighbor"], ["w _ _ rd (exception)", "weird"], ["s _ _ ze (exception)", "seize"], ["for _ _ gn (exception)", "foreign"]],
  },
  {
    id: "double", title: "Doubling the last letter", level: "B1",
    rule: "When a word ends in one vowel + one consonant and the last part is stressed, double the consonant before -ed, -ing, -er or -est.",
    examples: [["stop + ed", "stopped"], ["run + ing", "running"], ["big + er", "bigger"], ["begin + ing", "beginning"], ["open + ed", "opened (stress is on o-)"], ["rain + ing", "raining (two vowels)"]],
    exceptions: ["American English does not double l when the stress is not on it: traveled, canceled, modeling", "Words ending in w, x or y never double: fixing, playing, showed"],
    items: [["stop + ed", "stopped"], ["plan + ing", "planning"], ["hot + est", "hottest"], ["swim + er", "swimmer"], ["begin + ing", "beginning"], ["refer + ed", "referred"], ["prefer + ing", "preferring"], ["occur + ence", "occurrence"], ["visit + ed", "visited"], ["open + ing", "opening"], ["travel + ed (US)", "traveled"], ["fix + ing", "fixing"]],
  },
  {
    id: "silent-e", title: "Dropping the silent e", level: "A2",
    rule: "Drop the final silent e before a suffix that starts with a vowel (-ing, -ed, -able). Keep it before a suffix that starts with a consonant (-ful, -less, -ment).",
    examples: [["make + ing", "making"], ["hope + ed", "hoped"], ["use + able", "usable"], ["hope + ful", "hopeful"], ["care + less", "careless"], ["excite + ment", "excitement"]],
    exceptions: ["Keep e after soft c or g before -able/-ous: noticeable, manageable, courageous", "be + ing = being, see + ing = seeing", "American: judgment, argument, truly, ninth"],
    items: [["make + ing", "making"], ["write + ing", "writing"], ["hope + ed", "hoped"], ["love + able", "lovable"], ["use + ful", "useful"], ["care + ful", "careful"], ["move + ment", "movement"], ["notice + able", "noticeable"], ["manage + able", "manageable"], ["argue + ment", "argument"], ["true + ly", "truly"], ["nine + th", "ninth"]],
  },
  {
    id: "y-to-i", title: "Changing y to i", level: "A2",
    rule: "When a word ends in consonant + y, change y to i before adding a suffix, unless the suffix is -ing. If a vowel comes before the y, keep the y.",
    examples: [["happy + ness", "happiness"], ["carry + ed", "carried"], ["easy + ly", "easily"], ["carry + ing", "carrying"], ["play + ed", "played"], ["enjoy + ment", "enjoyment"]],
    exceptions: ["pay → paid, say → said, lay → laid", "day + ly = daily", "shy → shyly, dry → dryness"],
    items: [["happy + ness", "happiness"], ["try + ed", "tried"], ["study + ing", "studying"], ["beauty + ful", "beautiful"], ["busy + ly", "busily"], ["play + er", "player"], ["enjoy + able", "enjoyable"], ["say + ed", "said"], ["pay + ed", "paid"], ["day + ly", "daily"], ["lazy + ness", "laziness"], ["hurry + ing", "hurrying"]],
  },
  {
    id: "plurals", title: "Plurals", level: "A1",
    rule: "Add -s to most nouns. Add -es after s, x, z, ch and sh. Consonant + y becomes -ies. Many words ending in f or fe become -ves.",
    examples: [["book", "books"], ["box", "boxes"], ["church", "churches"], ["city", "cities"], ["day", "days"], ["knife", "knives"]],
    exceptions: ["photos, pianos, radios (no e)", "potatoes, tomatoes, heroes (with e)", "child → children, person → people, mouse → mice, man → men"],
    items: [["box → plural", "boxes"], ["wish → plural", "wishes"], ["bus → plural", "buses"], ["city → plural", "cities"], ["baby → plural", "babies"], ["key → plural", "keys"], ["leaf → plural", "leaves"], ["wife → plural", "wives"], ["potato → plural", "potatoes"], ["photo → plural", "photos"], ["child → plural", "children"], ["mouse → plural", "mice"]],
  },
  {
    id: "able-ible", title: "-able or -ible", level: "B1",
    rule: "If the part before the ending is a full word, it is usually -able (accept → acceptable). If it is not a full word, it is usually -ible (vis- → visible).",
    examples: [["accept", "acceptable"], ["comfort", "comfortable"], ["break", "breakable"], ["vis-", "visible"], ["poss-", "possible"], ["terr-", "terrible"]],
    exceptions: ["capable, probable, vulnerable (not full words, but -able)", "flexible, collapsible, digestible (full words, but -ible)"],
    items: [["read + able/ible", "readable"], ["depend + able/ible", "dependable"], ["fashion + able/ible", "fashionable"], ["vis + able/ible", "visible"], ["poss + able/ible", "possible"], ["horr + able/ible", "horrible"], ["ed + able/ible", "edible"], ["incred + able/ible", "incredible"], ["respons + able/ible", "responsible"], ["cap + able/ible", "capable"], ["flex + able/ible", "flexible"], ["accept + able/ible", "acceptable"]],
  },
  {
    id: "silent", title: "Silent letters", level: "A2",
    rule: "Some letters are written but not spoken: k before n, w before r, b after m, gh in the middle, and h at the start of some words.",
    examples: [["know", "silent k"], ["write", "silent w"], ["climb", "silent b"], ["night", "silent gh"], ["hour", "silent h"], ["psychology", "silent p"]],
    exceptions: ["Pronounce the h in house, happy, hotel", "Pronounce the b in number, member"],
    items: [["_nife (silent letter?)", "knife"], ["_nee", "knee"], ["_rong", "wrong"], ["_rist", "wrist"], ["clim_", "climb"], ["thum_", "thumb"], ["dau_ _ter", "daughter"], ["li_ _t", "light"], ["_our", "hour"], ["_onest", "honest"], ["_sychology", "psychology"], ["ans_er", "answer"]],
  },
  {
    id: "ful-ly", title: "-ful and -ly", level: "B1",
    rule: "The suffix -ful has one l (careful). Add -ly to the whole word, so -ful + -ly = -fully, and al + ly = ally.",
    examples: [["care + ful", "careful"], ["careful + ly", "carefully"], ["real + ly", "really"], ["final + ly", "finally"], ["usual + ly", "usually"], ["accidental + ly", "accidentally"]],
    exceptions: ["full has two l's on its own, but one l as a suffix", "public + ly = publicly (not publically)"],
    items: [["help + ful", "helpful"], ["grate + ful", "grateful"], ["success + ful", "successful"], ["beautiful + ly", "beautifully"], ["careful + ly", "carefully"], ["real + ly", "really"], ["usual + ly", "usually"], ["final + ly", "finally"], ["actual + ly", "actually"], ["basic + ly", "basically"], ["accidental + ly", "accidentally"], ["public + ly", "publicly"]],
  },
  {
    id: "cede", title: "-cede, -ceed or -sede", level: "C1",
    rule: "Only one word ends in -sede: supersede. Three end in -ceed: exceed, proceed, succeed. All the others end in -cede.",
    examples: [["supersede", "the only -sede"], ["exceed", "-ceed"], ["proceed", "-ceed"], ["succeed", "-ceed"], ["precede", "-cede"], ["concede", "-cede"]],
    exceptions: ["proceed but procedure (one e)", "exceed but excess"],
    items: [["super___", "supersede"], ["ex___", "exceed"], ["pro___", "proceed"], ["suc___", "succeed"], ["pre___", "precede"], ["con___", "concede"], ["re___", "recede"], ["inter___", "intercede"], ["se___", "secede"], ["proced___ (noun)", "procedure"]],
  },
];
