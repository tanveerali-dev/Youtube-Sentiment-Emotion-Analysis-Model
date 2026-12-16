import pandas as pd
from src.config import LABELS, CLEAN_CODE
from src.text_cleaning import clean_text


def basic_clean(frame: pd.DataFrame) -> pd.DataFrame:
    """Drop empty rows, fix the label typo, keep valid labels, drop duplicate texts."""
    frame = frame.dropna(subset=['text', 'label']).copy()            # dropna FIRST (before astype)
    frame['text'] = frame['text'].astype(str)
    frame['label'] = frame['label'].astype(str).str.strip().replace({'Neative': 'Negative'})
    frame = frame[frame['label'].isin(LABELS)]
    return frame.drop_duplicates(subset=['text']).reset_index(drop=True)


def remove_duplicates_and_conflicts(frame: pd.DataFrame) -> pd.DataFrame:
    """After cleaning, drop repeated texts and texts that carry conflicting labels."""
    frame = frame.drop_duplicates(subset=['cleaned_text', 'label'])
    n_labels = frame.groupby('cleaned_text')['label'].nunique()
    conflicting = n_labels[n_labels > 1].index
    return frame[~frame['cleaned_text'].isin(conflicting)].reset_index(drop=True)


def prepare(frame: pd.DataFrame, language: str):
    """Run the notebook's Steps 4, 7 and 8. Returns the clean frame and row counts per step."""
    steps = {'raw_rows': len(frame)}
    frame = basic_clean(frame)
    steps['after_basic_cleaning'] = len(frame)
    code = CLEAN_CODE[language]
    frame['cleaned_text'] = frame['text'].apply(lambda value: clean_text(value, code))
    frame = frame[frame['cleaned_text'] != ''].reset_index(drop=True)
    steps['after_removing_empty'] = len(frame)
    frame = remove_duplicates_and_conflicts(frame)
    steps['after_duplicates_and_conflicts'] = len(frame)
    return frame, steps
