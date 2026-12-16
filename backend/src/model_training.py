from sklearn.base import clone
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV, StratifiedKFold, cross_val_score
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC
from src.config import RANDOM_STATE
from src.feature_engineering import make_vectorizer

# Three candidate models. The app uses DEPLOYED; the others are trained so the
# performance page can show why it was chosen.
SPECS = {
    'Naive Bayes': (MultinomialNB(fit_prior=False), {'clf__alpha': [0.05, 0.1, 0.3, 0.5, 1.0]}),
    'Logistic Regression': (LogisticRegression(max_iter=1000, class_weight='balanced'), {'clf__C': [0.5, 1, 3, 10]}),
    'Linear SVM': (LinearSVC(class_weight='balanced', random_state=RANDOM_STATE), {'clf__C': [0.1, 0.3, 1, 3]}),
}
DEPLOYED = 'Linear SVM'


def make_pipeline(name: str):
    classifier, grid = SPECS[name]
    return Pipeline([('tfidf', make_vectorizer()), ('clf', clone(classifier))]), grid


def train(x_train, y_train, name: str, fast=False):
    """Pick the best setting with 3-fold CV on the training data only (macro-F1)."""
    pipeline, grid = make_pipeline(name)
    if fast: grid = {key: values[:2] for key, values in grid.items()}
    search = GridSearchCV(pipeline, grid, cv=3, scoring='f1_macro').fit(x_train, y_train)
    return search.best_estimator_, search.best_params_, float(search.best_score_)


def cross_validated_f1(model, x_train, y_train) -> float:
    folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    return float(cross_val_score(model, x_train, y_train, cv=folds, scoring='f1_macro').mean())
