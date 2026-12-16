import pandas as pd
from src.config import LABELS, LANGUAGES, save_json


def validate_frame(frame: pd.DataFrame, min_per_class=50) -> dict:
    """Report critical errors and warnings for one dataset."""
    errors, warnings = [], []
    if frame.empty: errors.append('Dataset is empty')
    if not {'text', 'label'}.issubset(frame.columns): errors.append('Columns text and label are required')
    if not errors:
        labels = frame['label'].astype(str).str.strip().replace({'Neative': 'Negative'})
        unknown = sorted(set(labels.dropna()) - set(LABELS) - {'nan'})
        if unknown: warnings.append(f'Rows with unknown labels will be dropped: {unknown}')
        if frame['text'].isna().any(): warnings.append(f"{int(frame['text'].isna().sum())} rows without text will be dropped")
        if frame['label'].isna().any(): warnings.append(f"{int(frame['label'].isna().sum())} rows without label will be dropped")
        counts = labels[labels.isin(LABELS)].value_counts()
        if set(counts.index) != set(LABELS) or counts.min() < min_per_class:
            errors.append(f'Each class needs at least {min_per_class} examples')
        if counts.nunique() > 1: warnings.append('Class distribution is imbalanced')
        duplicates = int(frame.duplicated(subset=['text']).sum())
        if duplicates: warnings.append(f'{duplicates} duplicate texts will be removed')
    return {'valid': not errors, 'errors': errors, 'warnings': warnings, 'rows': len(frame),
            'class_distribution': {str(k): int(v) for k, v in frame['label'].value_counts().items()} if 'label' in frame else {}}


def validate(frames: dict, root, min_per_class=50) -> dict:
    report = {key: validate_frame(frames[key], min_per_class) for key in LANGUAGES}
    save_json(root / 'reports/validation.json', report)
    problems = [f'{key}: {e}' for key, r in report.items() for e in r['errors']]
    if problems: raise ValueError('Data validation failed: ' + '; '.join(problems))
    return report
