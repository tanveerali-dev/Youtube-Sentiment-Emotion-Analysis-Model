import json
import logging
import joblib
import numpy as np
from src.config import ROOT, LABELS, LANGUAGES, CLEAN_CODE, MODEL_FILES, DETECTOR_FILE, METADATA_FILE
from src.language_detection import detect, prepare_for_detection
from src.text_cleaning import clean_text

# A comment is treated as one language when the detector is at least this sure. Below it the comment
# is called 'mixed' and both models are blended by their language probabilities.
MIXED_BELOW = 0.75

PROFANITY = {'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'bastard', 'bc', 'mc', 'madarchod', 'bhenchod', 'chutiya', 'harami', 'randi'}


def mask_term(term: str) -> str:
    """Hide offensive words in the performance page (kept as-is in the saved metadata)."""
    return ' '.join('?' if w == 'qmark' else w[0] + '*' * (len(w) - 1) if w in PROFANITY else w for w in term.split())


def softmax_scores(decision: np.ndarray) -> np.ndarray:
    """Turn SVM decision scores into percentages that add up to 100.

    These are relative scores across the three classes, not calibrated probabilities.
    """
    shifted = decision - decision.max(axis=1, keepdims=True)
    exp = np.exp(shifted)
    return 100 * exp / exp.sum(axis=1, keepdims=True)


class PredictionService:
    def __init__(self, root=ROOT):
        self.root = root
        self.models, self.detector, self.metadata = {}, None, {}

    def load(self) -> 'PredictionService':
        try:
            metadata = json.loads((self.root / METADATA_FILE).read_text(encoding='utf-8'))
            models = {key: joblib.load(self.root / MODEL_FILES[key]) for key in LANGUAGES}
            detector = joblib.load(self.root / DETECTOR_FILE)
            for key, model in models.items():
                if list(model.named_steps['clf'].classes_) != LABELS or not hasattr(model, 'decision_function'):
                    raise ValueError(f'{key} model does not match the expected classes {LABELS}')
            self.models, self.detector, self.metadata = models, detector, metadata
        except Exception:
            logging.exception('Model artifacts could not be loaded. Run: python -m src.training_pipeline')
            self.models, self.detector, self.metadata = {}, None, {}
        return self

    @property
    def ready(self) -> bool:
        return bool(self.models) and self.detector is not None

    def classify(self, language: str, texts: list[str]) -> list[dict | None]:
        """Predict many comments in one language.

        Returns None for a comment when nothing in it is a word the model knows
        (for example only emoji it never saw). Guessing there would be noise.
        """
        cleaned = [clean_text(t, CLEAN_CODE[language]) for t in texts]
        results: list[dict | None] = [None] * len(texts)
        usable = [i for i, c in enumerate(cleaned) if c]
        if not usable: return results
        model = self.models[language]
        features = model.named_steps['tfidf'].transform([cleaned[i] for i in usable])
        known = np.asarray(features.getnnz(axis=1)) > 0
        if not known.any(): return results
        decision = model.named_steps['clf'].decision_function(features[known])
        scores = softmax_scores(decision)
        classes = [str(c) for c in model.named_steps['clf'].classes_]
        for row, index in enumerate([i for i, ok in zip(usable, known) if ok]):
            best = int(np.argmax(decision[row]))
            results[index] = {'language': language, 'label': classes[best], 'confidence': round(float(scores[row][best]), 1),
                              'scores': {c: round(float(scores[row][i]), 1) for i, c in enumerate(classes)},
                              'cleaned_text': cleaned[index]}
        return results

    def classify_auto(self, texts: list[str]) -> list[dict | None]:
        """Detect the language of every comment and classify it.

        Clearly English or Roman Urdu comments use that language's model. Mixed comments use both models,
        and their scores are averaged with the detector's language probabilities as weights.
        Returns None for a comment that neither model can read.
        """
        if not texts: return []
        probabilities = self.detector.predict_proba([prepare_for_detection(t) for t in texts])
        classes = [str(c) for c in self.detector.classes_]
        per_language = {language: self.classify(language, texts) for language in LANGUAGES}
        results: list[dict | None] = []
        for i, row in enumerate(probabilities):
            prob = {c: float(p) for c, p in zip(classes, row)}
            top = max(prob, key=prob.get)
            available = {lang: per_language[lang][i] for lang in LANGUAGES if per_language[lang][i] is not None}
            if not available:
                results.append(None)
                continue
            if prob[top] >= MIXED_BELOW:
                language = top if top in available else next(iter(available))
                chosen = {**available[language], 'language': language}
            else:
                weights = {lang: prob[lang] for lang in available}
                total = sum(weights.values()) or 1.0
                scores = {label: round(sum(available[lang]['scores'][label] * weights[lang] for lang in available) / total, 1) for label in LABELS}
                label = max(scores, key=scores.get)
                dominant = max(available, key=lambda lang: weights[lang])
                chosen = {'language': 'mixed', 'label': label, 'confidence': scores[label], 'scores': scores,
                          'cleaned_text': available[dominant]['cleaned_text']}
            chosen['language_scores'] = {lang: round(prob.get(lang, 0.0) * 100, 1) for lang in LANGUAGES}
            results.append(chosen)
        return results

    def detect_languages(self, texts: list[str]) -> list[tuple[str, float]]:
        return detect(self.detector, texts)

    def info(self) -> dict:
        meta = self.metadata
        return {k: meta[k] for k in ['model_name', 'model_version', 'algorithm', 'class_labels', 'languages', 'training_date',
                                     'sklearn_version', 'selection', 'language_detector']} | {
            'datasets': {key: meta['per_language'][key]['dataset'] for key in LANGUAGES}}

    def metrics(self) -> dict:
        meta = self.metadata
        languages = {}
        for key in LANGUAGES:
            block = meta['per_language'][key]
            languages[key] = {'dataset': block['dataset'], 'best_params': block['best_params'], 'metrics': block['metrics'],
                              'comparison': block['comparison'],
                              'top_terms': {label: [mask_term(t) for t in terms] for label, terms in block['top_terms'].items()}}
        return {'class_labels': meta['class_labels'], 'deployed_model': meta['selection']['deployed_model'],
                'languages': languages, 'language_detector': meta['language_detector']}
