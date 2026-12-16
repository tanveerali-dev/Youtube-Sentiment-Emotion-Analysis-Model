from src.config import LABELS, LANGUAGES
from src.language_detection import script_status

MAX_TEXT = 600


def _breakdown(rows: list[dict]) -> dict:
    counts = {label: sum(1 for r in rows if r['label'] == label) for label in LABELS}
    total = len(rows)
    percentages = {label: round(100 * counts[label] / total, 1) if total else 0.0 for label in LABELS}
    return {'analyzed': total, 'counts': counts, 'percentages': percentages}


def _verdict(percentages: dict, analyzed: int):
    if not analyzed: return None, 'No comments could be analyzed'
    ranked = sorted(LABELS, key=lambda label: percentages[label], reverse=True)
    top, second = ranked[0], ranked[1]
    if percentages[top] >= 50: return top, f'Mostly {top.lower()}'
    if percentages[top] - percentages[second] >= 10: return top, f'Leaning {top.lower()}'
    return top, 'Mixed'


def analyze_comments(prediction, comments: list[dict]) -> dict:
    """Detect the language of each comment (English, Roman Urdu or mixed), classify it, and summarise the video."""
    skipped = {'unsupported_script': 0, 'no_text': 0}
    candidates = []
    for comment in comments:
        status = script_status(comment['text'])
        if status == 'ok': candidates.append(comment)
        elif status == 'unsupported': skipped['unsupported_script'] += 1
        else: skipped['no_text'] += 1

    rows = []
    for comment, result in zip(candidates, prediction.classify_auto([c['text'] for c in candidates]) if candidates else []):
        if result is None:
            skipped['no_text'] += 1
            continue
        rows.append({**comment, 'text': comment['text'][:MAX_TEXT], 'language': result['language'],
                     'label': result['label'], 'confidence': result['confidence']})
    order = {c['id']: i for i, c in enumerate(comments)}
    rows.sort(key=lambda r: order.get(r['id'], 0))

    summary = _breakdown(rows)
    dominant, verdict = _verdict(summary['percentages'], summary['analyzed'])
    summary.update({'fetched': len(comments), 'skipped': skipped, 'dominant': dominant, 'verdict': verdict,
                    'net_score': round(summary['percentages']['Positive'] - summary['percentages']['Negative'], 1)})
    return {'summary': summary,
            'by_language': {key: _breakdown([r for r in rows if r['language'] == key]) for key in [*LANGUAGES, 'mixed']},
            'comments': rows}
