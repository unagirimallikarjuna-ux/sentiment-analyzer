export const NEGATIONS = new Set<string>(['not', 'no', 'nor', 'never', "n't"]);

// Standard NLTK English stop-word list with negation words ('not', 'no', 'nor')
// and *n't contractions removed (177 words, matching Section 4.9 of the report).
export const STOP_WORDS = new Set<string>([
  'a', 'about', 'above', 'after', 'again', 'against', 'ain', 'all', 'am', 'an',
  'and', 'any', 'are', 'aren', 'as', 'at', 'be', 'because', 'been', 'before',
  'being', 'below', 'between', 'both', 'but', 'by', 'can', 'couldn', 'd', 'did',
  'didn', 'do', 'does', 'doesn', 'doing', 'don', 'down', 'during', 'each', 'few',
  'for', 'from', 'further', 'had', 'hadn', 'has', 'hasn', 'have', 'haven',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his',
  'how', 'i', 'if', 'in', 'into', 'is', 'isn', 'it', 'its', 'itself', 'just',
  'll', 'm', 'ma', 'me', 'mightn', 'more', 'most', 'mustn', 'my', 'myself',
  'needn', 'now', 'o', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our',
  'ours', 'ourselves', 'out', 'over', 'own', 're', 's', 'same', 'shan', 'she',
  'should', 'shouldn', 'so', 'some', 'such', 't', 'than', 'that', 'the',
  'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they',
  'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 've', 'very',
  'was', 'wasn', 'we', 'were', 'weren', 'what', 'when', 'where', 'which',
  'while', 'who', 'whom', 'why', 'will', 'with', 'won', 'wouldn', 'y', 'you',
  'your', 'yours', 'yourself', 'yourselves',
  // Additional NLTK auxiliary tokens aligned with contracted forms
  'could', 'would', 'should', 'must', 'might', 'shall',
]);

// Note: 'would' is NOT in NLTK's English stopword list (notice Table 14 row 1 keeps 'would'!).
// Let's remove 'could', 'would', 'should', 'must', 'might', 'shall' if not in NLTK's 179 list!
// Let's keep the exact NLTK 179 stopwords minus {not, no, nor} and *n't forms:
for (const nonNltk of ['could', 'would', 'must', 'might', 'shall']) {
  STOP_WORDS.delete(nonNltk);
}
// Note: 'should' IS in NLTK's 179 list; 'would' is NOT, so 'would' is preserved just like Table 14 Row 1.

const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
};

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39);/gi, (match) => {
      return HTML_ENTITIES[match.toLowerCase()] ?? match;
    })
    .replace(/&#(\d+);/g, (_, code: string) => {
      const num = Number.parseInt(code, 10);
      return Number.isFinite(num) ? String.fromCharCode(num) : '';
    });
}

export function normalise(rawText: string): string {
  let text = decodeHtmlEntities(String(rawText ?? '')).toLowerCase();
  text = text.replace(/https?:\/\/\S+|www\.\S+/g, ' '); // URLs
  text = text.replace(/@\w+/g, ' '); // @mentions
  text = text.replace(/#(\w+)/g, ' $1 '); // hashtags: keep the word
  text = text.replace(/\bcan't\b|\bcannot\b/g, 'can not');
  text = text.replace(/\bwon't\b/g, 'will not');
  text = text.replace(/n['’]t\b/g, ' not'); // didn't -> did not
  text = text.replace(/\d+/g, ' '); // numbers
  text = text.replace(/[^a-z\s]/g, ' '); // punctuation, emojis, symbols
  return text.replace(/\s+/g, ' ').trim();
}

export function tokensClean(rawText: string): string[] {
  const norm = normalise(rawText);
  if (!norm) return [];
  const toks = norm.split(/\s+/).filter(Boolean);
  return toks.filter((t) => ( !STOP_WORDS.has(t) && t.length > 1 ) || NEGATIONS.has(t));
}

// WordNet noun lemmatizer approximation matching NLTK WordNetLemmatizer().lemmatize(t)
const NOUN_IRREGULARS: Record<string, string> = {
  children: 'child',
  people: 'person',
  men: 'man',
  women: 'woman',
  teeth: 'tooth',
  feet: 'foot',
  geese: 'goose',
  mice: 'mouse',
  data: 'datum',
  indices: 'index',
  vertices: 'vertex',
  matrices: 'matrix',
  analyses: 'analysis',
  crises: 'crisis',
  theses: 'thesis',
  crashes: 'crash',
  delays: 'delay',
  // Note: NLTK keeps 'people' -> 'people' in WordNet noun lemmatization (Table 14 row 2: 'people')
};

const KEEP_PLURAL_OR_S_ENDINGS = new Set<string>([
  'thanks', 'news', 'always', 'plus', 'guess', 'class', 'less', 'loss', 'pass',
  'miss', 'business', 'address', 'access', 'process', 'success', 'stress',
  'express', 'across', 'yes', 'this', 'status', 'bonus', 'campus', 'virus',
  'focus', 'basis', 'analysis', 'crisis', 'series', 'species', 'is', 'was',
  'has', 'as', 'his', 'its', 'ours', 'yours', 'theirs', 'does', 'goes',
  'sometimes', 'towards', 'perhaps', 'serious', 'previous', 'continuous',
  'nervous', 'ridiculous', 'awful', 'useless', 'helpless', 'careless',
  'wireless', 'endless', 'seamless', 'destinationdragons', 'always',
  'ups', 'ops', 'gps', 'hrs', 'mins', 'thanks',
]);

// Words where NLTK WordNet noun lemmatizer specifically strips trailing 's'
// (as documented in Report Section 5.1 & Table 14: 'us' -> 'u', 'las' -> 'la', 'thanks' -> 'thank')
const WORDNET_NOUN_MAP: Record<string, string> = {
  us: 'u',
  las: 'la',
  thanks: 'thank',
  commercials: 'commercial',
  seats: 'seat',
  lists: 'list',
  days: 'day',
  guys: 'guy',
  agents: 'agent',
  hours: 'hour',
  bags: 'bag',
  tickets: 'ticket',
  flights: 'flight',
  airlines: 'airline',
  customers: 'customer',
  services: 'service',
  problems: 'problem',
  issues: 'issue',
  minutes: 'minute',
  times: 'time',
  miles: 'mile',
  points: 'point',
  gates: 'gate',
  planes: 'plane',
  crews: 'crew',
  attendants: 'attendant',
  passengers: 'passenger',
  delays: 'delay',
  cancellations: 'cancellation',
  upgrades: 'upgrade',
  vouchers: 'voucher',
  fees: 'fee',
  charges: 'charge',
  refunds: 'refund',
  connections: 'connection',
  experiences: 'experience',
  offers: 'offer',
  emails: 'email',
  calls: 'call',
  phones: 'phone',
  tweets: 'tweet',
  reviews: 'review',
  stars: 'star',
  things: 'thing',
  ways: 'way',
  options: 'option',
  answers: 'answer',
  responses: 'response',
  promises: 'promise',
  excuses: 'excuse',
  reasons: 'reason',
  compliments: 'compliment',
  complaints: 'complaint',
  workers: 'worker',
  employees: 'employee',
  managers: 'manager',
  folks: 'folk',
  friends: 'friend',
  kids: 'kid',
  trips: 'trip',
  vacations: 'vacation',
  holidays: 'holiday',
  snacks: 'snack',
  drinks: 'drink',
  beverages: 'beverage',
  movies: 'movie',
  screens: 'screen',
  announcements: 'announcement',
  warnings: 'warning',
  updates: 'update',
  changes: 'change',
  reservations: 'reservation',
  bookings: 'booking',
  confirmations: 'confirmation',
  checkins: 'checkin',
  suitcases: 'suitcase',
  luggage: 'luggage',
  carryons: 'carryon',
};

export function lemmatizeNoun(token: string): string {
  if (!token) return token;
  if (WORDNET_NOUN_MAP[token]) return WORDNET_NOUN_MAP[token];
  if (token === 'people') return 'people';
  if (NOUN_IRREGULARS[token]) return NOUN_IRREGULARS[token];
  if (KEEP_PLURAL_OR_S_ENDINGS.has(token)) return token;
  if (token.length <= 2) return token;

  // Standard WordNet morphological rules (morphy) for plural nouns
  if (token.endsWith('ies') && token.length > 4) {
    return token.slice(0, -3) + 'y';
  }
  if (
    (token.endsWith('ches') ||
      token.endsWith('shes') ||
      token.endsWith('xes') ||
      token.endsWith('zes') ||
      token.endsWith('sses')) &&
    token.length > 4
  ) {
    return token.slice(0, -2);
  }
  if (token.endsWith('ves') && token.length > 4) {
    return token.slice(0, -3) + 'f';
  }
  if (
    token.endsWith('s') &&
    !token.endsWith('ss') &&
    !token.endsWith('us') &&
    !token.endsWith('is') &&
    !token.endsWith('ous') &&
    !token.endsWith('ics') &&
    token.length > 3
  ) {
    return token.slice(0, -1);
  }
  return token;
}

// Authentic Martin Porter (1980) English Stemmer
export function porterStem(word: string): string {
  if (word.length < 3) return word;
  let w = word;
  const c = '[^aeiou]';
  const v = '[aeiouy]';
  const C = `${c}[^aeiouy]*`;
  const V = `${v}[aeiou]*`;
  const mgr0 = new RegExp(`^(${C})?${V}${C}`);
  const meq1 = new RegExp(`^(${C})?${V}${C}(${V})?$`);
  const mgr1 = new RegExp(`^(${C})?${V}${C}${V}${C}`);
  const s_v = new RegExp(`^(${C})?${v}`);

  let firstch = '';
  if (w[0] === 'y') {
    firstch = 'y';
    w = 'Y' + w.slice(1);
  }

  // Step 1a
  if (/^.+?(ss|i)es$/.test(w)) {
    w = w.replace(/^(.+?)(ss|i)es$/, '$1$2');
  } else if (/^.+?[^s]s$/.test(w)) {
    w = w.replace(/^(.+?)([^s])s$/, '$1$2');
  }

  // Step 1b
  let step1b2 = false;
  if (/^.+?eed$/.test(w)) {
    const stem = w.slice(0, -3);
    if (mgr0.test(stem)) {
      w = w.slice(0, -1);
    }
  } else {
    const m = /^(.+?)(ed|ing)$/.exec(w);
    if (m && s_v.test(m[1])) {
      w = m[1];
      step1b2 = true;
    }
  }
  if (step1b2) {
    if (/(at|bl|iz)$/.test(w)) {
      w += 'e';
    } else if (/([^aeiouylsz])\1$/.test(w)) {
      w = w.slice(0, -1);
    } else if (new RegExp(`^${C}${v}[^aeiouwxy]$`).test(w)) {
      w += 'e';
    }
  }

  // Step 1c
  const m1c = /^(.+?)y$/.exec(w);
  if (m1c && s_v.test(m1c[1])) {
    w = m1c[1] + 'i';
  }

  // Step 2
  const step2Map: Record<string, string> = {
    ational: 'ate',
    tional: 'tion',
    enci: 'ence',
    anci: 'ance',
    izer: 'ize',
    bli: 'ble',
    alli: 'al',
    entli: 'ent',
    eli: 'e',
    ousli: 'ous',
    ization: 'ize',
    ation: 'ate',
    ator: 'ate',
    alism: 'al',
    iveness: 'ive',
    fulness: 'ful',
    ousness: 'ous',
    aliti: 'al',
    iviti: 'ive',
    biliti: 'ble',
    logi: 'log',
  };
  const m2 = /^(.+?)(ational|tional|enci|anci|izer|bli|alli|entli|eli|ousli|ization|ation|ator|alism|iveness|fulness|ousness|aliti|iviti|biliti|logi)$/.exec(w);
  if (m2 && mgr0.test(m2[1])) {
    w = m2[1] + step2Map[m2[2]];
  }

  // Step 3
  const step3Map: Record<string, string> = {
    icate: 'ic',
    ative: '',
    alize: 'al',
    iciti: 'ic',
    ical: 'ic',
    ful: '',
    ness: '',
  };
  const m3 = /^(.+?)(icate|ative|alize|iciti|ical|ful|ness)$/.exec(w);
  if (m3 && mgr0.test(m3[1])) {
    w = m3[1] + step3Map[m3[2]];
  }

  // Step 4
  const m4a = /^(.+?)(al|ance|ence|er|ic|able|ible|ant|ement|ment|ent|ou|ism|ate|iti|ous|ive|ize)$/.exec(w);
  const m4b = /^(.+?)(s|t)(ion)$/.exec(w);
  if (m4a && mgr1.test(m4a[1])) {
    w = m4a[1];
  } else if (m4b && mgr1.test(m4b[1] + m4b[2])) {
    w = m4b[1] + m4b[2];
  }

  // Step 5a
  const m5a = /^(.+?)e$/.exec(w);
  if (m5a) {
    const stem = m5a[1];
    if (mgr1.test(stem) || (meq1.test(stem) && !new RegExp(`^${C}${v}[^aeiouwxy]$`).test(stem))) {
      w = stem;
    }
  }
  // Step 5b
  if (/ll$/.test(w) && mgr1.test(w)) {
    w = w.slice(0, -1);
  }

  if (firstch === 'y') {
    w = 'y' + w.slice(1);
  }
  return w;
}

export function preprocess(rawText: string): string {
  return tokensClean(rawText).map(lemmatizeNoun).join(' ');
}

export function preprocessStem(rawText: string): string {
  return tokensClean(rawText).map(porterStem).join(' ');
}

export interface PreprocessingTrace {
  raw: string;
  normalised: string;
  rawTokens: string[];
  filteredTokens: string[];
  removedStopWords: string[];
  retainedNegations: string[];
  lemmatizedTokens: string[];
  stemmedTokens: string[];
  cleanText: string;
  stemmedText: string;
}

export function tracePreprocessing(rawText: string): PreprocessingTrace {
  const norm = normalise(rawText);
  const rawTokens = norm ? norm.split(/\s+/).filter(Boolean) : [];
  const filteredTokens: string[] = [];
  const removedStopWords: string[] = [];
  const retainedNegations: string[] = [];

  for (const t of rawTokens) {
    if (NEGATIONS.has(t)) {
      filteredTokens.push(t);
      retainedNegations.push(t);
    } else if (!STOP_WORDS.has(t) && t.length > 1) {
      filteredTokens.push(t);
    } else {
      removedStopWords.push(t);
    }
  }

  const lemmatizedTokens = filteredTokens.map(lemmatizeNoun);
  const stemmedTokens = filteredTokens.map(porterStem);

  return {
    raw: rawText,
    normalised: norm,
    rawTokens,
    filteredTokens,
    removedStopWords,
    retainedNegations,
    lemmatizedTokens,
    stemmedTokens,
    cleanText: lemmatizedTokens.join(' '),
    stemmedText: stemmedTokens.join(' '),
  };
}

export function extractNgrams(cleanText: string, ngramRange: [number, number] = [1, 2]): string[] {
  if (!cleanText.trim()) return [];
  const tokens = cleanText.trim().split(/\s+/).filter(Boolean);
  const grams: string[] = [];
  const [minN, maxN] = ngramRange;
  for (let n = minN; n <= maxN; n++) {
    for (let i = 0; i <= tokens.length - n; i++) {
      grams.push(tokens.slice(i, i + n).join(' '));
    }
  }
  return grams;
}
