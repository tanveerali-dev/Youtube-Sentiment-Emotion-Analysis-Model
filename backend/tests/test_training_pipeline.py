import json
from src.config import BASE, MODEL_FILES, DETECTOR_FILE, METADATA_FILE
from src.training_pipeline import run


def test_pipeline_runs_on_a_small_sample(tmp_path):
    metadata = run(root=tmp_path, raw_dir=BASE / 'data/raw', with_eda=False, fast=True)
    for key in MODEL_FILES: assert (tmp_path / MODEL_FILES[key]).exists()
    assert (tmp_path / DETECTOR_FILE).exists()
    saved = json.loads((tmp_path / METADATA_FILE).read_text(encoding='utf-8'))
    assert saved['selection']['deployed_model'] == 'Linear SVM'
    english = metadata['per_language']['english']
    assert len(english['comparison']) == 3 and len(english['metrics']['confusion_matrix']) == 3
