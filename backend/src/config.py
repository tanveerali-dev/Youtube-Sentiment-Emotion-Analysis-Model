from pathlib import Path
import os
import json
from dotenv import load_dotenv

BASE = Path(__file__).resolve().parents[1]
load_dotenv(BASE / '.env')
ROOT = Path(os.getenv('SENTIMENT_ARTIFACT_DIR') or BASE)
ROOT = (ROOT if ROOT.is_absolute() else BASE / ROOT).resolve()

# Labels are alphabetical, which is also the sklearn `classes_` order and reads as a spectrum.
LABELS = ['Negative', 'Neutral', 'Positive']
LANGUAGES = ['english', 'roman_urdu']
LANGUAGE_NAMES = {'english': 'English', 'roman_urdu': 'Roman Urdu'}
CLEAN_CODE = {'english': 'eng', 'roman_urdu': 'urdu'}   # language code used by clean_text()
DATA_FILES = {'english': 'split_english_dataset.csv', 'roman_urdu': 'split_urdu_dataset.csv'}
MODEL_FILES = {'english': 'models/sentiment_english_svm.joblib',
               'roman_urdu': 'models/sentiment_roman_urdu_svm.joblib'}
DETECTOR_FILE = 'models/language_detector.joblib'
METADATA_FILE = 'models/model_metadata.json'
MODEL_VERSION = '1.0.0'
RANDOM_STATE = 42


def save_json(path: Path, value: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, allow_nan=False, ensure_ascii=False), encoding='utf-8')


def youtube_api_key() -> str:
    """Read at request time so editing .env and restarting is enough."""
    return os.getenv('YOUTUBE_API_KEY', '').strip()
