import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from src.config import LABELS


def make_vectorizer() -> TfidfVectorizer:
    """Words and word pairs (so `achha nhi` becomes one feature), top 10,000 by frequency."""
    return TfidfVectorizer(max_features=10000, ngram_range=(1, 2))


def top_terms(model, count=10) -> dict:
    """Words with the largest weight for each class in the fitted linear model."""
    vocabulary = np.array(model.named_steps['tfidf'].get_feature_names_out())
    weights = model.named_steps['clf'].coef_
    classes = [str(c) for c in model.named_steps['clf'].classes_]
    return {label: vocabulary[np.argsort(weights[classes.index(label)])[::-1][:count]].tolist() for label in LABELS}
