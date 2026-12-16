import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from collections import Counter
from src.config import LABELS, LANGUAGES, LANGUAGE_NAMES, save_json

COLORS = {'Negative': '#e8506a', 'Neutral': '#7c84e8', 'Positive': '#14b88c'}


def eda(frames: dict, root) -> dict:
    """Explore the training data only, so test comments cannot influence decisions."""
    figures = root / 'reports/figures'
    figures.mkdir(parents=True, exist_ok=True)
    summary = {}
    fig, axes = plt.subplots(1, 2, figsize=(11, 4))
    for ax, key in zip(axes, LANGUAGES):
        counts = frames[key]['label'].value_counts().reindex(LABELS)
        ax.bar(counts.index, counts.values, color=[COLORS[label] for label in counts.index])
        ax.set_title(f'{LANGUAGE_NAMES[key]}: comments per class')
    plt.tight_layout(); plt.savefig(figures / 'class_distribution.png'); plt.close()

    fig, axes = plt.subplots(1, 2, figsize=(11, 4))
    for ax, key in zip(axes, LANGUAGES):
        lengths = frames[key]['text'].str.split().str.len()
        ax.hist(lengths.clip(upper=80), bins=30, color='#7c84e8')
        ax.set_title(f'{LANGUAGE_NAMES[key]}: words per comment (capped at 80)')
    plt.tight_layout(); plt.savefig(figures / 'length_distribution.png'); plt.close()

    for key in LANGUAGES:
        frame = frames[key]
        words = Counter(' '.join(frame['cleaned_text']).split()).most_common(15)
        summary[key] = {'rows': len(frame),
                        'class_distribution': {k: int(v) for k, v in frame['label'].value_counts().items()},
                        'average_words': round(float(frame['text'].str.split().str.len().mean()), 1),
                        'top_words': [{'word': w, 'count': c} for w, c in words]}
    save_json(root / 'reports/eda_summary.json', summary)
    return summary
