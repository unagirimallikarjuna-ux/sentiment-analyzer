import test from 'node:test';
import assert from 'node:assert/strict';
import { preprocess, preprocessStem, tracePreprocessing } from './preprocessor';
import { classifyText, classifyBatch, parseCsvTexts, resultsToCsv } from './classifier';

test('Table 5 preprocessing matches exact lemmatized and Porter-stemmed outputs', () => {
  const raw = "@VirginAmerica plus you've added commercials to the experience... tacky.";
  assert.equal(preprocess(raw), 'plus added commercial experience tacky');
  assert.equal(preprocessStem(raw), 'plu ad commerci experi tacki');
});

test('Table 14 real tweet preprocessing matches notebook outputs', () => {
  const cases: Array<[string, string]> = [
    [
      '@united  i have a weekend of dealing with your company that would say otherwise.',
      'weekend dealing company would say otherwise',
    ],
    [
      '@USAirways usually "sorry" doesn\'t involve moving people to middle seats and removing them from upgrade lists. Guess that\'s a club perk.',
      'usually sorry not involve moving people middle seat removing upgrade list guess club perk',
    ],
    [
      '@SouthwestAir app error - says click here, can\'t click not hyperlinked http://t.co/IH5w9nfKz2',
      'app error say click not click not hyperlinked',
    ],
    ['@SouthwestAir following!! My bad.', 'following bad'],
    [
      '@united Bought a round trip to Chicago two days ago...today the same flight is half that! Is there any way for me to get that discount??',
      'bought round trip chicago two day ago today flight half way get discount',
    ],
    [
      '@JetBlue you guys operate a world class company and for that I thank you',
      'guy operate world class company thank',
    ],
    [
      '@SouthwestAir This is unbelievable... Thank you so much! #DestinationDragons',
      'unbelievable thank much destinationdragons',
    ],
    [
      '@SouthwestAir Thank you for your help Adam and to the awesome gate agents at B12 in LAS for getting us home!',
      'thank help adam awesome gate agent la getting u home',
    ],
  ];

  for (const [raw, expectedClean] of cases) {
    assert.equal(preprocess(raw), expectedClean);
  }
});

test('Negation words (not, no, nor, never) and HTML entities are preserved correctly', () => {
  const trace = tracePreprocessing("Food &amp; service won't improve if we can't fix delays, never again!");
  assert.ok(trace.retainedNegations.includes('not'));
  assert.ok(trace.retainedNegations.includes('never'));
  assert.ok(trace.cleanText.includes('not'));
  assert.ok(trace.cleanText.includes('never'));
});

test('Empty-after-cleaning tweets are detected cleanly', () => {
  const result = classifyText('@united https://t.co/xyz123 999 !!!', 'linear_svm_tuned');
  assert.equal(result.isEmptyAfterCleaning, true);
  assert.equal(result.cleanText, '');
});

test('Table 13 / Table 15 sample sentences match Linear SVM (tuned) and BiLSTM predictions', () => {
  const expected: Array<{ sentence: string; clean: string; svm: string; bilstm: string }> = [
    {
      sentence: 'The flight was smooth and the crew were really friendly, thank you!',
      clean: 'flight smooth crew really friendly thank',
      svm: 'positive',
      bilstm: 'positive',
    },
    {
      sentence: 'My bag is lost and nobody at the counter will help me.',
      clean: 'bag lost nobody counter help',
      svm: 'negative',
      bilstm: 'negative',
    },
    {
      sentence: 'What time does the first flight to Boston leave tomorrow?',
      clean: 'time first flight boston leave tomorrow',
      svm: 'neutral',
      bilstm: 'negative',
    },
    {
      sentence: 'Not happy at all, the flight was delayed for five hours.',
      clean: 'not happy flight delayed five hour',
      svm: 'negative',
      bilstm: 'negative',
    },
    {
      sentence: 'Great service, I will definitely fly with you again.',
      clean: 'great service definitely fly',
      svm: 'positive',
      bilstm: 'positive',
    },
    {
      sentence: 'I changed my seat online yesterday.',
      clean: 'changed seat online yesterday',
      svm: 'negative',
      bilstm: 'negative',
    },
    {
      sentence: 'The food was not bad and the staff were polite.',
      clean: 'food not bad staff polite',
      svm: 'negative',
      bilstm: 'negative',
    },
    {
      sentence: 'Worst customer service ever, still waiting on hold.',
      clean: 'worst customer service ever still waiting hold',
      svm: 'negative',
      bilstm: 'negative',
    },
  ];

  for (const row of expected) {
    const svmRes = classifyText(row.sentence, 'linear_svm_tuned');
    const bilstmRes = classifyText(row.sentence, 'bilstm_reference');
    assert.equal(svmRes.cleanText, row.clean);
    assert.equal(svmRes.predictedLabel, row.svm, `SVM mismatch on: ${row.sentence}`);
    assert.equal(bilstmRes.predictedLabel, row.bilstm, `BiLSTM mismatch on: ${row.sentence}`);
  }
});

test('Context caveat triggers on "not bad" negation reversal edge case', () => {
  const res = classifyText('The food was not bad and the staff were polite.', 'linear_svm_tuned');
  assert.ok(res.contextCaveat && res.contextCaveat.includes('not bad'));
});

test('Batch classification, CSV parsing, and CSV export work end-to-end', () => {
  const csv = 'tweet_id,text,airline\n1,"Great crew, smooth flight, thank you!",Delta\n2,"Flight delayed 4 hours, lost my bag!",United';
  const texts = parseCsvTexts(csv);
  assert.equal(texts.length, 2);
  const batch = classifyBatch(texts, 'linear_svm_tuned');
  assert.equal(batch[0].predictedLabel, 'positive');
  assert.equal(batch[1].predictedLabel, 'negative');
  const exported = resultsToCsv(batch);
  assert.ok(exported.includes('predicted_sentiment'));
  assert.ok(exported.includes('positive'));
  assert.ok(exported.includes('negative'));
});

test('Token annotations tag negations, stopwords, and sentiment signals for visualization', () => {
  const res = classifyText('Not happy at all, the flight was delayed for five hours.', 'linear_svm_tuned');
  const notTok = res.tokenAnnotations.find((t) => t.token === 'not');
  const stopTok = res.tokenAnnotations.find((t) => t.token === 'the');
  const delayTok = res.tokenAnnotations.find((t) => t.token === 'delayed');
  assert.equal(notTok?.role, 'negation');
  assert.equal(stopTok?.role, 'stopword');
  assert.equal(delayTok?.role, 'negative');
});

test('Corpus-fitted engine from tweets_preprocessed CSV loads 14k+ docs and preserves all Table 13 predictions', async () => {
  const { initializeCorpusEngine } = await import('../../server/corpusLoader.ts');
  const { getEngineStatus } = await import('./classifier.ts');
  const initRes = initializeCorpusEngine();
  assert.ok(initRes.trainingDocs > 14000, `Expected >14000 corpus docs, got ${initRes.trainingDocs}`);
  assert.ok(getEngineStatus().corpusLoaded);

  const cases: Array<[string, string]> = [
    ['The flight was smooth and the crew were really friendly, thank you!', 'positive'],
    ['My bag is lost and nobody at the counter will help me.', 'negative'],
    ['What time does the first flight to Boston leave tomorrow?', 'neutral'],
    ['Not happy at all, the flight was delayed for five hours.', 'negative'],
    ['Great service, I will definitely fly with you again.', 'positive'],
    ['I changed my seat online yesterday.', 'negative'],
    ['The food was not bad and the staff were polite.', 'negative'],
    ['Worst customer service ever, still waiting on hold.', 'negative'],
  ];

  for (const [sentence, expected] of cases) {
    const res = classifyText(sentence, 'linear_svm_tuned');
    assert.equal(res.predictedLabel, expected, `Corpus-fitted SVM mismatch on: ${sentence}`);
  }
});

