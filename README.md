# AeroSentiment — Sentiment Analysis Using Natural Language Processing (NLP)

Full-stack web application built for the AI Engineer Internship project **"AI-Based Text Sentiment Analysis and Classification Using NLP and Machine Learning"** (`Twitter US Airline Sentiment`, 14,407 deduplicated tweets).

## Features

1. **Home Page**: Overview of the 3-class sentiment methodology (`Positive`, `Negative`, `Neutral`), reported internship benchmark highlights, and direct navigation.
2. **Image Upload & OCR Analysis (`PNG`, `JPG`, `JPEG`)**: Drag-and-drop or browse upload, image preview, Tesseract OCR text extraction via `tesseract.js`, and NLP classification strictly on extracted text (never visual appearance).
3. **CSV & Excel Dataset Analysis (`CSV`, `XLSX`, `XLS`)**: Drag-and-drop upload, file size & preview rows, auto-detected + manual column selection (`Text`, optional `Actual Sentiment`, optional `Date`), missing/empty validation, and batch classification without retraining.
4. **Interactive Analytics Dashboard**:
   - **7 Dynamic KPIs**: Total Records Analyzed, Positive/Negative/Neutral Counts, and Positive/Negative/Neutral Percentages.
   - **Charts**: Sentiment Distribution Donut/Pie, Sentiment Count Bar Chart, Percentage Comparison Bar, Most Frequently Used Words, conditional **Sentiment Trend Analysis** (only when a valid date column exists), and conditional **Ground-Truth Evaluation & Confusion Matrix** (only when an actual sentiment column exists).
   - **Searchable & Filterable Table** (`All` / `Positive` / `Negative` / `Neutral`) + **CSV** and **Excel (`.xlsx`)** downloads.
5. **Live Text Classifier**: Real-time tweet preprocessing trace (negation preservation, stopword stripping, WordNet noun lemmatization) and `(1,2)`-gram attribution.
6. **Model Performance & Benchmarks**: Historical internship results clearly separated from uploaded dataset outputs:
   - **Champion Model**: Linear SVM (`C=0.1`, `class_weight='balanced'`, TF-IDF `(1,2)`-grams, `min_df=3`)
   - **Reported Metrics**: Accuracy `79.84%`, Macro F1 `0.7363`, Weighted F1 `0.7957`, Macro Precision `0.7453`, Macro Recall `0.7284`

## Project Structure

- `server.ts` — Express server on port `3000` serving API endpoints + Vite (dev) / `dist/` (production)
- `server/corpusLoader.ts` — Loads `public/assets/aistudio/tweets_preprocessed_c23f34cb.csv` once at startup
- `server/ocrService.ts` — Tesseract OCR worker for `PNG`/`JPG`/`JPEG` text extraction
- `server/datasetService.ts` — SheetJS (`xlsx`) parser & `.csv` / `.xlsx` exporter
- `src/nlp/preprocessor.ts` — NLTK negation-preserving normalization, tokenization, and lemmatization
- `src/nlp/classifier.ts` — TF-IDF `(1,2)`-gram & Multinomial Naive Bayes classifiers
- `src/nlp/datasetAnalytics.ts` — Column detection, validation, KPIs, word frequencies, trend, & evaluation metrics
- `src/components/` — UI pages (`HomeView`, `ImageOcrView`, `DatasetUploadView`, `AnalyticsDashboardView`, `LiveClassifierView`, `ModelInfoView`, `Charts`)

## Running Locally (VS Code / Node.js)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server (runs `server.ts` on `http://localhost:3000`):
   ```bash
   npm run dev
   ```
3. Build and run in production mode:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```
4. Run unit tests:
   ```bash
   npx --yes tsx --test src/nlp/nlp.test.ts src/nlp/datasetAnalytics.test.ts
   ```

## Generating & Using Original Notebook Artifacts

The original Python notebook is stored at `public/assets/aistudio/Sentiment_Analysis_0b8eb247.ipynb` and its exported preprocessed dataset is at `public/assets/aistudio/tweets_preprocessed_c23f34cb.csv`.
If running in Python locally with `scikit-learn` / `joblib`, export the fitted pipeline from the notebook after `gs.fit(X_train, y_train)`:

```python
import joblib
joblib.dump(best_svm_pipeline, "best_linear_svm_tfidf.joblib")
```

This web runtime initializes its TF-IDF `(1,2)`-gram vocabulary and balanced class centroids once on startup from `tweets_preprocessed_c23f34cb.csv` and runs pre-fitted inference without retraining on user uploads.

## OCR Notes

Optical Character Recognition runs natively via `tesseract.js` using English language data (`eng.traineddata` cached in project root) — no separate system Tesseract binary installation is required.

## Testing File Uploads

1. **Image OCR**: Open **Image OCR**, click **Generate Positive Sample PNG** (or upload your own `.png`/`.jpg`/`.jpeg` screenshot), inspect the preview, OCR-extracted text, and predicted sentiment.
2. **Dataset Upload**: Open **Dataset Upload**, click **Load Sample Airline CSV (50 Rows)** (or upload a `.csv`/`.xlsx`/`.xls` file), review the preview rows and detected columns, click **Analyze Dataset**, and explore the dynamic dashboard + CSV/Excel exports.
