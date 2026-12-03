import type { SentimentLabel } from '../nlp/classifier';

export const PROJECT_METADATA = {
  title: 'AI-Based Text Sentiment Analysis and Classification Using NLP and Machine Learning',
  shortTitle: 'AeroSentiment',
  datasetName: 'Twitter US Airline Sentiment',
  datasetSource: 'Figure Eight (CrowdFlower) · Kaggle',
  randomState: 42,
  author: 'Unnagiri Naga Mallikarjuna Rao',
  regNo: '11523050751',
  institution: 'Department of Artificial Intelligence and Data Science, Dhanalakshmi Srinivasan University',
  organisation: 'Jyesta Co. Private Limited',
  role: 'AI Engineer Intern',
  period: '10 January 2026 – 10 March 2026',
  certificateNo: 'JC-20260318-FOH3AR0Y',
  supervisor: 'Dr. N. Shanmugapriya',
};

export const DATASET_SUMMARY = {
  rawRows: 14640,
  rawColumns: 15,
  duplicateRows: 36,
  duplicateTweetIds: 155,
  duplicateTexts: 213,
  afterDedupRows: 14427,
  emptyAfterCleaningRemoved: 20,
  finalRows: 14407,
  trainRows: 11525,
  testRows: 2882,
  bowVocabSize: 13579,
  tfidfVocabSize: 13579,
  unigramOnlyVocabSize: 8997,
  lstmVocabSize: 8565,
  lstmParams: 1084867,
  charsMean: 104.16,
  charsMedian: 115,
  charsMax: 186,
  wordsMean: 17.72,
  wordsMedian: 19,
  wordsMax: 36,
  cleanWordsMean: 8.94,
  wordsByClass: {
    negative: 19.69,
    neutral: 14.45,
    positive: 14.27,
  },
  classDistributionRaw: [
    { label: 'negative' as SentimentLabel, count: 9178, pct: 62.69 },
    { label: 'neutral' as SentimentLabel, count: 3099, pct: 21.17 },
    { label: 'positive' as SentimentLabel, count: 2363, pct: 16.14 },
  ],
  classDistributionAfterDedup: [
    { label: 'negative' as SentimentLabel, count: 9080, pct: 62.94 },
    { label: 'neutral' as SentimentLabel, count: 3057, pct: 21.19 },
    { label: 'positive' as SentimentLabel, count: 2290, pct: 15.87 },
  ],
  classDistributionFinal: [
    { label: 'negative' as SentimentLabel, count: 9075, pct: 62.99 },
    { label: 'neutral' as SentimentLabel, count: 3045, pct: 21.14 },
    { label: 'positive' as SentimentLabel, count: 2287, pct: 15.87 },
  ],
  splitDistribution: {
    train: { negative: 7260, neutral: 2436, positive: 1829 },
    test: { negative: 1815, neutral: 609, positive: 458 },
  },
  airlines: [
    { name: 'United', count: 3822, pct: 26.11 },
    { name: 'US Airways', count: 2913, pct: 19.90 },
    { name: 'American', count: 2759, pct: 18.85 },
    { name: 'Southwest', count: 2420, pct: 16.53 },
    { name: 'Delta', count: 2222, pct: 15.18 },
    { name: 'Virgin America', count: 504, pct: 3.44 },
  ],
};

// Exact Top 12 Words per Class from Fig 4 & Notebook Cell 7
export const TOP_WORDS_BY_CLASS: Record<SentimentLabel, Array<{ word: string; count: number }>> = {
  negative: [
    { word: 'flight', count: 3335 },
    { word: 'not', count: 3169 },
    { word: 'no', count: 1305 },
    { word: 'hour', count: 1105 },
    { word: 'get', count: 1012 },
    { word: 'cancelled', count: 907 },
    { word: 'customer', count: 775 },
    { word: 'service', count: 766 },
    { word: 'time', count: 744 },
    { word: 'bag', count: 659 },
    { word: 'help', count: 615 },
    { word: 'hold', count: 610 },
  ],
  neutral: [
    { word: 'flight', count: 775 },
    { word: 'not', count: 358 },
    { word: 'get', count: 238 },
    { word: 'please', count: 180 },
    { word: 'need', count: 178 },
    { word: 'help', count: 169 },
    { word: 'thanks', count: 152 },
    { word: 'dm', count: 132 },
    { word: 'would', count: 128 },
    { word: 'no', count: 117 },
    { word: 'ticket', count: 110 },
    { word: 'time', count: 108 },
  ],
  positive: [
    { word: 'thanks', count: 579 },
    { word: 'flight', count: 440 },
    { word: 'thank', count: 431 },
    { word: 'great', count: 234 },
    { word: 'not', count: 196 },
    { word: 'service', count: 162 },
    { word: 'love', count: 135 },
    { word: 'customer', count: 123 },
    { word: 'guy', count: 121 },
    { word: 'get', count: 119 },
    { word: 'time', count: 109 },
    { word: 'good', count: 108 },
  ],
};

export interface ModelBenchmarkRow {
  model: string;
  features: string;
  category: 'Baseline' | 'Tuned (GridSearchCV)' | 'Deep Learning';
  accuracy: number;
  precisionMacro: number;
  recallMacro: number;
  f1Macro: number;
  f1Weighted: number;
  trainSeconds: number | null;
  isWinner?: boolean;
}

// Table 6, Table 7, Table 9, Table 11 exact values from Notebook Cell 10, 12, 14, 17
export const MODEL_BENCHMARKS: ModelBenchmarkRow[] = [
  {
    model: 'Linear SVM (tuned)',
    features: 'TF-IDF',
    category: 'Tuned (GridSearchCV)',
    accuracy: 0.7984,
    precisionMacro: 0.7453,
    recallMacro: 0.7284,
    f1Macro: 0.7363,
    f1Weighted: 0.7957,
    trainSeconds: 30.0,
    isWinner: true,
  },
  {
    model: 'Logistic Regression (tuned)',
    features: 'TF-IDF',
    category: 'Tuned (GridSearchCV)',
    accuracy: 0.7831,
    precisionMacro: 0.7197,
    recallMacro: 0.7314,
    f1Macro: 0.7251,
    f1Weighted: 0.7836,
    trainSeconds: 80.0,
  },
  {
    model: 'Logistic Regression',
    features: 'BoW',
    category: 'Baseline',
    accuracy: 0.7876,
    precisionMacro: 0.7397,
    recallMacro: 0.7073,
    f1Macro: 0.7217,
    f1Weighted: 0.7840,
    trainSeconds: 0.317,
  },
  {
    model: 'Linear SVM',
    features: 'TF-IDF',
    category: 'Baseline',
    accuracy: 0.7807,
    precisionMacro: 0.7360,
    recallMacro: 0.6827,
    f1Macro: 0.7047,
    f1Weighted: 0.7726,
    trainSeconds: 0.104,
  },
  {
    model: 'Naive Bayes (tuned)',
    features: 'BoW',
    category: 'Tuned (GridSearchCV)',
    accuracy: 0.7731,
    precisionMacro: 0.7184,
    recallMacro: 0.6941,
    f1Macro: 0.7043,
    f1Weighted: 0.7671,
    trainSeconds: 19.0,
  },
  {
    model: 'Linear SVM',
    features: 'BoW',
    category: 'Baseline',
    accuracy: 0.7700,
    precisionMacro: 0.7092,
    recallMacro: 0.6977,
    f1Macro: 0.7030,
    f1Weighted: 0.7693,
    trainSeconds: 0.420,
  },
  {
    model: 'Logistic Regression',
    features: 'TF-IDF',
    category: 'Baseline',
    accuracy: 0.7876,
    precisionMacro: 0.7681,
    recallMacro: 0.6653,
    f1Macro: 0.7011,
    f1Weighted: 0.7723,
    trainSeconds: 0.334,
  },
  {
    model: 'BiLSTM (Keras)',
    features: 'Learned embeddings',
    category: 'Deep Learning',
    accuracy: 0.7713,
    precisionMacro: 0.7129,
    recallMacro: 0.6588,
    f1Macro: 0.6801,
    f1Weighted: 0.7600,
    trainSeconds: 17.0,
  },
  {
    model: 'Naive Bayes',
    features: 'BoW',
    category: 'Baseline',
    accuracy: 0.7689,
    precisionMacro: 0.7376,
    recallMacro: 0.6488,
    f1Macro: 0.6792,
    f1Weighted: 0.7522,
    trainSeconds: 0.022,
  },
  {
    model: 'Naive Bayes',
    features: 'TF-IDF',
    category: 'Baseline',
    accuracy: 0.7124,
    precisionMacro: 0.7910,
    recallMacro: 0.4950,
    f1Macro: 0.5258,
    f1Weighted: 0.6514,
    trainSeconds: 0.015,
  },
];

// Table 8 & Fig 6: Linear SVM (tuned) per-class report & confusion matrix
export const BEST_MODEL_REPORT = [
  { cls: 'Negative', precision: 0.8608, recall: 0.8926, f1: 0.8764, support: 1815 },
  { cls: 'Neutral', precision: 0.6365, recall: 0.5895, f1: 0.6121, support: 609 },
  { cls: 'Positive', precision: 0.7385, recall: 0.7031, f1: 0.7204, support: 458 },
];

export const CONFUSION_MATRIX_LABELS: SentimentLabel[] = ['negative', 'neutral', 'positive'];

export const CONFUSION_MATRIX = [
  [1620, 140, 55],
  [191, 359, 59],
  [71, 65, 322],
];

// Table 9: GridSearchCV 5-fold StratifiedKFold results
export const GRID_SEARCH_RESULTS = [
  {
    model: 'Naive Bayes',
    candidates: 48,
    cvF1Macro: 0.6990,
    testAccuracy: 0.7731,
    testF1Macro: 0.7043,
    bestParams: 'alpha = 0.5; features = BoW (CountVectorizer); min_df = 3; ngram_range = (1, 2)',
  },
  {
    model: 'Logistic Regression',
    candidates: 60,
    cvF1Macro: 0.7239,
    testAccuracy: 0.7831,
    testF1Macro: 0.7251,
    bestParams: 'C = 1; class_weight = balanced; min_df = 1; ngram_range = (1, 2)',
  },
  {
    model: 'Linear SVM',
    candidates: 60,
    cvF1Macro: 0.7295,
    testAccuracy: 0.7984,
    testF1Macro: 0.7363,
    bestParams: 'C = 0.1; class_weight = balanced; min_df = 3; ngram_range = (1, 2)',
  },
];

// Table 10 & Fig 7: BiLSTM Training History
export const BILSTM_HISTORY = [
  { epoch: 1, trainAcc: 0.7074, valAcc: 0.7962, trainLoss: 0.6967, valLoss: 0.5317, best: true },
  { epoch: 2, trainAcc: 0.8439, valAcc: 0.7936, trainLoss: 0.4187, valLoss: 0.5628, best: false },
  { epoch: 3, trainAcc: 0.8943, valAcc: 0.7892, trainLoss: 0.2924, valLoss: 0.6740, best: false },
];

// Table 14: Real tweets from Appendix B before and after preprocessing
export interface SampleDatasetTweet {
  id: number;
  airline: string;
  rawText: string;
  cleanText: string;
  stemmedText: string;
  label: SentimentLabel;
}

export const SAMPLE_DATASET_TWEETS: SampleDatasetTweet[] = [
  {
    id: 1,
    airline: 'United',
    rawText: '@united  i have a weekend of dealing with your company that would say otherwise.',
    cleanText: 'weekend dealing company would say otherwise',
    stemmedText: 'weekend deal compani would say otherwis',
    label: 'negative',
  },
  {
    id: 2,
    airline: 'US Airways',
    rawText: '@USAirways usually "sorry" doesn\'t involve moving people to middle seats and removing them from upgrade lists. Guess that\'s a club perk.',
    cleanText: 'usually sorry not involve moving people middle seat removing upgrade list guess club perk',
    stemmedText: 'usual sorri not involv move peopl middl seat remov upgrad list guess club perk',
    label: 'negative',
  },
  {
    id: 3,
    airline: 'Southwest',
    rawText: '@SouthwestAir app error - says click here, can\'t click not hyperlinked http://t.co/IH5w9nfKz2',
    cleanText: 'app error say click not click not hyperlinked',
    stemmedText: 'app error say click not click not hyperlink',
    label: 'negative',
  },
  {
    id: 4,
    airline: 'Southwest',
    rawText: '@SouthwestAir following!! My bad.',
    cleanText: 'following bad',
    stemmedText: 'follow bad',
    label: 'neutral',
  },
  {
    id: 5,
    airline: 'United',
    rawText: '@united Bought a round trip to Chicago two days ago...today the same flight is half that! Is there any way for me to get that discount??',
    cleanText: 'bought round trip chicago two day ago today flight half way get discount',
    stemmedText: 'bought round trip chicago two day ago today flight half way get discount',
    label: 'neutral',
  },
  {
    id: 6,
    airline: 'JetBlue',
    rawText: '@JetBlue you guys operate a world class company and for that I thank you',
    cleanText: 'guy operate world class company thank',
    stemmedText: 'guy oper world class compani thank',
    label: 'positive',
  },
  {
    id: 7,
    airline: 'Southwest',
    rawText: '@SouthwestAir This is unbelievable... Thank you so much! #DestinationDragons',
    cleanText: 'unbelievable thank much destinationdragons',
    stemmedText: 'unbeliev thank much destinationdragon',
    label: 'positive',
  },
  {
    id: 8,
    airline: 'Southwest',
    rawText: '@SouthwestAir Thank you for your help Adam and to the awesome gate agents at B12 in LAS for getting us home!',
    cleanText: 'thank help adam awesome gate agent la getting u home',
    stemmedText: 'thank help adam awesom gate agent la get us home',
    label: 'positive',
  },
];

// Table 13 & Table 15: 8 new evaluation sentences
export const SAMPLE_NEW_SENTENCES = [
  {
    id: 1,
    sentence: 'The flight was smooth and the crew were really friendly, thank you!',
    expectedSvm: 'positive' as SentimentLabel,
    expectedBilstm: 'positive' as SentimentLabel,
    note: 'Clear positive praise',
  },
  {
    id: 2,
    sentence: 'My bag is lost and nobody at the counter will help me.',
    expectedSvm: 'negative' as SentimentLabel,
    expectedBilstm: 'negative' as SentimentLabel,
    note: 'Lost baggage complaint',
  },
  {
    id: 3,
    sentence: 'What time does the first flight to Boston leave tomorrow?',
    expectedSvm: 'neutral' as SentimentLabel,
    expectedBilstm: 'negative' as SentimentLabel,
    note: 'Factual schedule question (Linear SVM identifies Neutral; BiLSTM misses)',
  },
  {
    id: 4,
    sentence: 'Not happy at all, the flight was delayed for five hours.',
    expectedSvm: 'negative' as SentimentLabel,
    expectedBilstm: 'negative' as SentimentLabel,
    note: 'Negation + delay ("not happy")',
  },
  {
    id: 5,
    sentence: 'Great service, I will definitely fly with you again.',
    expectedSvm: 'positive' as SentimentLabel,
    expectedBilstm: 'positive' as SentimentLabel,
    note: 'Direct positive feedback',
  },
  {
    id: 6,
    sentence: 'I changed my seat online yesterday.',
    expectedSvm: 'negative' as SentimentLabel,
    expectedBilstm: 'negative' as SentimentLabel,
    note: 'Domain skew: "changed" & "seat" occur mainly in complaints',
  },
  {
    id: 7,
    sentence: 'The food was not bad and the staff were polite.',
    expectedSvm: 'negative' as SentimentLabel,
    expectedBilstm: 'negative' as SentimentLabel,
    note: 'Context limit: rare bigram "not bad" falls back to negative unigrams',
  },
  {
    id: 8,
    sentence: 'Worst customer service ever, still waiting on hold.',
    expectedSvm: 'negative' as SentimentLabel,
    expectedBilstm: 'negative' as SentimentLabel,
    note: 'Strong negative service complaint',
  },
];

export const PIPELINE_STAGES = [
  { step: '01', title: 'Data Collection', detail: 'Load 14,640 tweets (15 columns), check missing values, remove 155 duplicate tweet_ids and 213 duplicate texts.' },
  { step: '02', title: 'Preprocessing', detail: 'Decode HTML entities, lowercase, strip URLs, @mentions, numbers, and punctuation, keep hashtag words, expand n\'t contractions.' },
  { step: '03', title: 'Tokenization & Negation', detail: 'Tokenize with NLTK word_tokenize, remove 177 stopwords while keeping not, no, nor, never, n\'t, then WordNet lemmatize.' },
  { step: '04', title: 'Feature Extraction', detail: 'Stratified 80/20 split (11,525 train / 2,882 test). Fit BoW & sublinear TF-IDF (1,2)-grams (13,579 terms) on train only.' },
  { step: '05', title: 'Model Building', detail: 'Configure Multinomial Naive Bayes, Logistic Regression, Linear SVM, and a 1.08M-param Keras BiLSTM.' },
  { step: '06', title: 'Training', detail: 'Train 6 baseline combinations (<0.5s each on CPU) and BiLSTM with Adam (1e-3) + EarlyStopping (patience=2).' },
  { step: '07', title: 'Evaluation', detail: 'Evaluate on 2,882 unseen test tweets using Accuracy, Macro Precision, Macro Recall, Macro F1, and Confusion Matrix.' },
  { step: '08', title: 'Improvement', detail: 'Run 5-fold StratifiedKFold GridSearchCV inside Pipeline (no leakage); Linear SVM (C=0.1, balanced) wins at 79.84% / 0.7363.' },
];

export const CODE_SNIPPETS = [
  {
    id: 'prep',
    title: 'NLTK Preprocessing with Negation Handling (Cell 5)',
    code: `NEGATIONS = {"not", "no", "nor", "never", "n't"}
STOP_WORDS = set(stopwords.words("english")) - NEGATIONS
STOP_WORDS = {w for w in STOP_WORDS if not w.endswith("n't")}
lemmatizer = WordNetLemmatizer()

def normalise(text):
    text = html.unescape(str(text)).lower()
    text = re.sub(r"https?://\\S+|www\\.\\S+", " ", text)
    text = re.sub(r"@\\w+", " ", text)
    text = re.sub(r"#(\\w+)", r" \\1 ", text)
    text = re.sub(r"\\bcan't\\b|\\bcannot\\b", "can not", text)
    text = re.sub(r"\\bwon't\\b", "will not", text)
    text = re.sub(r"n['’]t\\b", " not", text)
    text = re.sub(r"\\d+", " ", text)
    text = re.sub(r"[^a-z\\s]", " ", text)
    return re.sub(r"\\s+", " ", text).strip()

def tokens_clean(text):
    toks = word_tokenize(normalise(text))
    return [t for t in toks if t not in STOP_WORDS and len(t) > 1 or t in NEGATIONS]

def preprocess(text):
    return " ".join(lemmatizer.lemmatize(t) for t in tokens_clean(text))`,
  },
  {
    id: 'split_vec',
    title: 'Leak-Free Train/Test Split & Vectorisation (Cells 8–9)',
    code: `X_train, X_test, y_train, y_test = train_test_split(
    df["clean_text"], df["label"],
    test_size=0.20, stratify=df["label"], random_state=42
)

vectorizers = {
    "BoW": CountVectorizer(ngram_range=(1, 2), min_df=2),
    "TF-IDF": TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True),
}
for name, vec in vectorizers.items():
    Xtr = vec.fit_transform(X_train)  # fit on training data only
    Xte = vec.transform(X_test)`,
  },
  {
    id: 'gridsearch',
    title: 'Pipeline & 5-Fold GridSearchCV Tuning (Cell 12)',
    code: `cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
pipe = Pipeline([
    ("vec", TfidfVectorizer(sublinear_tf=True)),
    ("clf", LinearSVC(random_state=42)),
])
grid = {
    "vec__ngram_range": [(1, 1), (1, 2)],
    "vec__min_df": [1, 2, 3],
    "clf__C": [0.05, 0.1, 0.25, 0.5, 1],
    "clf__class_weight": [None, "balanced"],
}
gs = GridSearchCV(pipe, grid, scoring="f1_macro", cv=cv, n_jobs=-1)
gs.fit(X_train, y_train)`,
  },
  {
    id: 'bilstm',
    title: 'Keras Bidirectional LSTM Architecture (Cell 14)',
    code: `vectorize = layers.TextVectorization(
    max_tokens=10000, output_sequence_length=30, standardize=None
)
vectorize.adapt(X_tr_l.values)

lstm = keras.Sequential([
    keras.Input(shape=(30,), dtype="int64"),
    layers.Embedding(10000, 100, mask_zero=True),
    layers.Bidirectional(layers.LSTM(64)),
    layers.Dropout(0.5),
    layers.Dense(3, activation="softmax"),
])
lstm.compile(
    optimizer=keras.optimizers.Adam(1e-3),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"],
)
early = keras.callbacks.EarlyStopping(
    monitor="val_loss", patience=2, restore_best_weights=True
)`,
  },
];
