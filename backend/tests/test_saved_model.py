import json
import joblib
import pandas as pd
import pytest
import sklearn
from src.config import BASE, LABELS, LANGUAGES, MODEL_FILES, METADATA_FILE


def test_artifacts_exist_and_match_environment():
    for key in LANGUAGES: assert (BASE / MODEL_FILES[key]).exists()
    metadata = json.loads((BASE / METADATA_FILE).read_text(encoding='utf-8'))
    assert metadata['class_labels'] == LABELS
    assert metadata['sklearn_version'] == sklearn.__version__, 'Re-train with: python -m src.training_pipeline'


@pytest.mark.parametrize('language, minimum', [('english', 0.65), ('roman_urdu', 0.60)])
def test_saved_model_accuracy_on_held_out_data(language, minimum):
    model = joblib.load(BASE / MODEL_FILES[language])
    test = pd.read_csv(BASE / f'data/processed/{language}_test.csv')
    accuracy = (model.predict(test['cleaned_text'].fillna('')) == test['label']).mean()
    assert accuracy >= minimum
