"""Decide whether a comment is English or Roman Urdu (used for YouTube comments)."""
import re
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, Pipeline
from src.config import RANDOM_STATE

_LETTER = re.compile(r'[^\W\d_]', re.UNICODE)
_LATIN = re.compile(r'[A-Za-z\u00C0-\u024F]')


def script_share(text: str) -> float:
    """Share of letters that are Latin. Urdu, Arabic, Hindi or Chinese letters lower it."""
    letters = _LETTER.findall(text)
    if not letters: return 0.0
    return sum(1 for ch in letters if _LATIN.match(ch)) / len(letters)


def has_supported_script(text: str, minimum=0.7) -> bool:
    return script_share(text) >= minimum


def script_status(text: str, minimum=0.7) -> str:
    """'ok' for Latin-script text, 'no_letters' for emoji or numbers only, 'unsupported' for Urdu/Arabic/Hindi script."""
    if not _LETTER.search(text): return 'no_letters'
    return 'ok' if has_supported_script(text, minimum) else 'unsupported'


def prepare_for_detection(text: str) -> str:
    text = str(text).lower().replace('\u2019', "'")
    text = re.sub(r'http\S+|www\S+|@\w+', ' ', text)
    text = re.sub(r"[^a-z'\s]", ' ', text)
    return re.sub(r'\s+', ' ', text).strip()


# Short everyday YouTube-style phrases. The training datasets are long Reddit comments (English) and
# review/news comments (Roman Urdu), so short praise such as "great video" is under-represented.
# These seed phrases are repeated during training to correct that.
SEED_PHRASES = {
    'english': [
        'excellent video quality', 'awesome content man', 'loved this one', 'this is amazing', 'thanks for sharing this',
        'very helpful tutorial', 'so good', 'nice one', 'keep going', 'well explained', 'who else is here in 2024',
        'this deserves more views', 'what a legend', 'just subscribed', 'the sound quality is great', 'music is so relaxing',
        'best channel ever', 'can you explain this again', 'thank you so much', 'this was boring', 'waste of time',
        'terrible audio', 'i disagree with this', 'not worth watching', 'first comment', 'good job guys',
        'excellent explanation', 'like if you agree', 'this is fake', 'what is the name of this song',
        'love from pakistan', 'this video is useless', 'please make part two', 'underrated channel', 'brilliant work',
        'nice video', 'such a great video', 'video quality is great', 'great job on this video', 'i watched this twice', 'the ending was perfect', 'so disappointing', 'cant stop watching', 'real talk',
    ],
    'roman_urdu': [
        'kamal ka kaam hai', 'bohat maza aya', 'shukriya bhai', 'aap ne bohat acha samjhaya', 'bilkul sahi kaha',
        'ye kya bakwas hai', 'mujhe pasand aya', 'allah salamat rakhe', 'kya baat kar rahe ho', 'is ka link bhejo',
        'agli video jaldi layen', 'maza aa gaya bhai', 'bohat umda', 'ye theek nahi hai', 'sab ko salam',
        'awaz saaf nahi hai', 'kab upload karo ge', 'dil jeet liya', 'bohat zabardast', 'pakistan zindabad',
        'behtareen kaam', 'ye ghalat hai', 'samajh nahi aya', 'dubara samjhao', 'allah kare zor e qalam aur ziada',
        'mazedar hai', 'ye sab jhoot hai', 'bhai great ho aap', 'tasalli se samjhaya shukriya', 'bohat khoob',
        'ye video dekh ke maza nahi aya', 'jazakallah khair', 'bilkul bekar hai', 'is par aur video banao',
        'yaar kamal kar diya', 'meri taraf se dher saari dua', 'ye kaam ka nahi', 'sir ji aap ka jawab nahi',
        'aap log kahan se ho', 'mera dil khush ho gaya',
    ],
}
SEED_REPEAT = 5


def seed_training_data():
    texts, labels = [], []
    for language, phrases in SEED_PHRASES.items():
        for phrase in phrases * SEED_REPEAT:
            texts.append(prepare_for_detection(phrase)); labels.append(language)
    return texts, labels


def build_detector() -> Pipeline:
    features = FeatureUnion([
        ('chars', TfidfVectorizer(analyzer='char_wb', ngram_range=(1, 4), sublinear_tf=True, min_df=2)),
        ('words', TfidfVectorizer(ngram_range=(1, 1), sublinear_tf=True, min_df=2)),
    ])
    return Pipeline([('features', features),
                     ('clf', LogisticRegression(max_iter=2000, class_weight='balanced', random_state=RANDOM_STATE))])


def detect(detector, texts):
    """Return [(language_key, confidence)] for each text."""
    cleaned = [prepare_for_detection(t) for t in texts]
    probabilities = detector.predict_proba(cleaned)
    classes = list(detector.classes_)
    result = []
    for row in probabilities:
        index = int(np.argmax(row))
        result.append((classes[index], float(row[index])))
    return result
