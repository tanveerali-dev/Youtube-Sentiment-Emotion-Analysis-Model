import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, precision_recall_fscore_support
from src.config import LABELS, LANGUAGE_NAMES


def evaluate(model, x, y) -> dict:
    predicted = model.predict(x)
    metrics = {'accuracy': float(accuracy_score(y, predicted)), 'test_samples': int(len(y))}
    for average in ['macro', 'weighted']:
        p, r, f, _ = precision_recall_fscore_support(y, predicted, average=average, zero_division=0)
        metrics.update({f'precision_{average}': float(p), f'recall_{average}': float(r), f'f1_{average}': float(f)})
    metrics['confusion_matrix'] = confusion_matrix(y, predicted, labels=LABELS).tolist()
    metrics['classification_report'] = classification_report(y, predicted, labels=LABELS, output_dict=True, zero_division=0)
    metrics['class_labels'] = LABELS
    return metrics


def plot_confusion(matrix, language: str, root) -> None:
    figures = root / 'reports/figures'
    figures.mkdir(parents=True, exist_ok=True)
    sns.heatmap(matrix, annot=True, fmt='d', xticklabels=LABELS, yticklabels=LABELS, cmap='Blues')
    plt.title(f'{LANGUAGE_NAMES[language]}: Linear SVM'); plt.xlabel('Predicted'); plt.ylabel('Actual')
    plt.tight_layout(); plt.savefig(figures / f'confusion_matrix_{language}.png'); plt.close()
