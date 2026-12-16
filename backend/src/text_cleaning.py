"""Text cleaning shared by training and prediction.

This is the same logic as the notebook (Steps 5 and 6). Keeping one copy means the
model sees exactly the same kind of text when it is trained and when it predicts.
"""
import re
import emoji
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

# Negation words flip the meaning of a sentence, so they are NOT removed as stopwords.
NEGATIONS = {
    'not', 'no', 'never', 'nor', 'cannot', 'nothing', 'without', 'neither',
    'none', 'nobody', 'cant', 'couldnt',
    'nahi', 'nhi', 'nai', 'na',
}

ENG_STOPWORDS = set(ENGLISH_STOP_WORDS) - NEGATIONS

ROMAN_URDU_STOPWORDS = set([
    'hai', 'hain', 'ka', 'ki', 'ke', 'ko', 'mein', 'mai', 'main', 'se', 'aur',
    'bhi', 'ye', 'yeh', 'wo', 'woh', 'tha', 'thi', 'the', 'kar', 'kya', 'kia', 'kiya',
    'par', 'pe', 'to', 'toh', 'is', 'us', 'ap', 'aap', 'hum', 'tum', 'ho', 'kay',
    'raha', 'rahi', 'rahe', 'gaya', 'gayi', 'kuch', 'koi', 'ab', 'jab', 'tak', 'say',
    'kr', 'kry', 'kren', 'liye', 'lye', 'sath', 'ek', 'aik',
]) - NEGATIONS

# Common slang and spelling variations are mapped to one standard word.
NORMALIZATION = {
    'bht': 'bohat', 'boht': 'bohat', 'buhat': 'bohat',
    'acha': 'achha', 'achaa': 'achha', 'accha': 'achha',
    'bt': 'baat', 'bat': 'baat',
    'nyc': 'nice', 'gd': 'good', 'gr8': 'great', 'luv': 'love',
}


def clean_text(text, lang='eng'):
    """Clean one comment. `lang` is 'eng' for English or 'urdu' for Roman Urdu."""
    text = str(text).replace('\u2019', "'").lower()                      # curly apostrophe -> normal
    text = emoji.demojize(text, delimiters=(' emoji_', ' '))              # emoji -> word
    text = re.sub(r'\[(name|religion)\]', ' ', text)                      # remove [NAME] / [RELIGION]
    text = re.sub(r'http\S+|www\S+', ' ', text)                           # remove links
    text = re.sub(r'@\w+', ' ', text)                                     # remove @mentions
    text = re.sub(r'\?+', ' qmark ', text)                                # keep ? as a word (questions are mostly Neutral)
    text = text.replace('#', ' ')                                         # keep hashtag word
    text = text.replace("'", '')                                          # don't -> dont
    text = ' '.join(NORMALIZATION.get(w, w) for w in text.split())        # slang fix (before removing digits)
    text = re.sub(r'[^a-z_\s]', ' ', text)                                # keep only letters
    text = re.sub(r'(.)\1{2,}', r'\1\1', text)                            # waaaah -> waah
    text = re.sub(r'\s+', ' ', text).strip()

    words = text.split()
    stop = ENG_STOPWORDS if lang == 'eng' else ROMAN_URDU_STOPWORDS
    words = [w for w in words if w not in stop and len(w) >= 2]
    return ' '.join(words)
