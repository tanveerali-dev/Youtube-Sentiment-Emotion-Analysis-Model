import logging
import pandas as pd
from src.config import BASE, DATA_FILES, LANGUAGES


def ingest(raw_dir=None) -> dict:
    """Load the two labelled datasets (columns: text, label)."""
    raw_dir = raw_dir or BASE / 'data/raw'
    frames = {}
    for key in LANGUAGES:
        path = raw_dir / DATA_FILES[key]
        try:
            frame = pd.read_csv(path, encoding='utf-8', index_col=False)
        except Exception:
            logging.exception('Could not read %s', path)
            raise
        logging.info('Dataset %s shape=%s columns=%s labels=%s', key, frame.shape, list(frame.columns),
                     frame['label'].value_counts().to_dict() if 'label' in frame else 'missing')
        frames[key] = frame
    return frames


if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO)
    ingest()
