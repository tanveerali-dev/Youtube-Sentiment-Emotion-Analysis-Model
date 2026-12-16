const comment = (id, label, language, text, confidence = 80) => ({ id, author: `user_${id}`, text, likes: id === "c1" ? 3 : 0, published_at: null, language, label, confidence });

export const videoResponse = {
  video: { id: "dQw4w9WgXcQ", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", title: "Demo video", channel: "Demo channel", thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg", total_comments: 42 },
  summary: {
    analyzed: 4, fetched: 6, skipped: { unsupported_script: 1, no_text: 1 }, dominant: "Positive", verdict: "Mostly positive", net_score: 50,
    counts: { Negative: 1, Neutral: 1, Positive: 2 }, percentages: { Negative: 25, Neutral: 25, Positive: 50 },
  },
  by_language: {
    english: { analyzed: 2, counts: { Negative: 1, Neutral: 0, Positive: 1 }, percentages: { Negative: 50, Neutral: 0, Positive: 50 } },
    mixed: { analyzed: 0, counts: { Negative: 0, Neutral: 0, Positive: 0 }, percentages: { Negative: 0, Neutral: 0, Positive: 0 } },
    roman_urdu: { analyzed: 2, counts: { Negative: 0, Neutral: 1, Positive: 1 }, percentages: { Negative: 0, Neutral: 50, Positive: 50 } },
  },
  comments: [
    comment("c1", "Positive", "english", "I absolutely love this video"),
    comment("c2", "Positive", "roman_urdu", "bohat zabardast video hai"),
    comment("c3", "Negative", "english", "This is a waste of time"),
    comment("c4", "Neutral", "roman_urdu", "agla part kab aye ga"),
  ],
};

export const singleResponse = {
  language: "mixed", language_scores: { english: 55.2, roman_urdu: 44.8 }, label: "Negative", confidence: 50.3, scores: { Negative: 50.3, Neutral: 19.8, Positive: 29.9 }, cleaned_text: "not good qmark",
};

const report = (p, r, f, s) => ({ precision: p, recall: r, "f1-score": f, support: s });
const language = (accuracy, matrix, deployedBest) => ({
  dataset: { raw_rows: 1000, after_basic_cleaning: 990, after_removing_empty: 980, after_duplicates_and_conflicts: 970, train_rows: 776, test_rows: 194, class_distribution: { Negative: 300, Neutral: 400, Positive: 270 } },
  best_params: { clf__C: 0.1 },
  metrics: {
    accuracy, test_samples: 194, f1_macro: accuracy - 0.01, cv_macro_f1_train: accuracy - 0.02, class_labels: ["Negative", "Neutral", "Positive"], confusion_matrix: matrix,
    classification_report: { Negative: report(0.6, 0.6, 0.6, 60), Neutral: report(0.7, 0.7, 0.7, 80), Positive: report(0.8, 0.8, 0.8, 54) },
  },
  comparison: [
    { model: "Naive Bayes", accuracy: 0.6, macro_f1: 0.59, deployed: false },
    { model: "Logistic Regression", accuracy: deployedBest ? 0.65 : 0.72, macro_f1: 0.64, deployed: false },
    { model: "Linear SVM", accuracy, macro_f1: accuracy - 0.01, deployed: true },
  ],
  top_terms: { Negative: ["sad", "worst"], Neutral: ["?", "wonder"], Positive: ["love", "great"] },
});

export const metricsResponse = {
  class_labels: ["Negative", "Neutral", "Positive"], deployed_model: "Linear SVM",
  languages: {
    english: language(0.693, [[36, 20, 4], [10, 60, 10], [3, 12, 39]], true),
    roman_urdu: language(0.64, [[30, 25, 5], [15, 50, 15], [6, 14, 34]], false),
  },
  language_detector: { accuracy: 0.98, test_samples: 500, classes: ["english", "roman_urdu"] },
};
export const infoResponse = { model_name: "Comment Sentiment Classifier", model_version: "1.0.0", training_date: "2026-11-16T10:00:00+00:00", sklearn_version: "1.8.0" };
