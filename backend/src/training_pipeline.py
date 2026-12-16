import logging
from datetime import datetime, timezone
import joblib
import sklearn
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from src.config import (BASE, ROOT, LABELS, LANGUAGES, LANGUAGE_NAMES, MODEL_FILES, DETECTOR_FILE, METADATA_FILE,
                        MODEL_VERSION, RANDOM_STATE, save_json)
from src.data_ingestion import ingest
from src.data_validation import validate
from src.data_preprocessing import prepare
from src.eda import eda
from src.feature_engineering import top_terms
from src.language_detection import build_detector, prepare_for_detection, seed_training_data
from src.model_evaluation import evaluate, plot_confusion
from src.model_training import SPECS, DEPLOYED, train, cross_validated_f1


def run(root=ROOT, raw_dir=None, with_eda=True, fast=False):
    """Train every model, save the deployed Linear SVM per language plus the language detector.

    fast=True uses a small sample and a short grid (used by the tests only).
    """
    for directory in ['logs', 'models', 'data/processed', 'reports/figures']: (root / directory).mkdir(parents=True, exist_ok=True)
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s',
                        handlers=[logging.StreamHandler(), logging.FileHandler(root / 'logs/training.log')])
    frames = ingest(raw_dir or BASE / 'data/raw')
    validate(frames, root, min_per_class=10 if fast else 50)

    clean, splits, steps = {}, {}, {}
    for key in LANGUAGES:
        frame = frames[key]
        if fast: frame = frame.sample(n=min(900, len(frame)), random_state=RANDOM_STATE)
        clean[key], steps[key] = prepare(frame, key)
        train_frame, test_frame = train_test_split(clean[key], test_size=0.2, random_state=RANDOM_STATE,
                                                   stratify=clean[key]['label'])
        # Split before EDA so test comments cannot influence exploration or tuning.
        splits[key] = (train_frame, test_frame)
        for name, part in [('train', train_frame), ('test', test_frame)]:
            part.to_csv(root / f'data/processed/{key}_{name}.csv', index=False)
    if with_eda: eda({key: splits[key][0] for key in LANGUAGES}, root)

    per_language, all_metrics = {}, {}
    for key in LANGUAGES:
        train_frame, test_frame = splits[key]
        x_train, y_train, x_test, y_test = train_frame['cleaned_text'], train_frame['label'], test_frame['cleaned_text'], test_frame['label']
        comparison, deployed_model, deployed_params = [], None, None
        for name in SPECS:
            logging.info('Training %s | %s', LANGUAGE_NAMES[key], name)
            model, params, search_score = train(x_train, y_train, name, fast=fast)
            result = evaluate(model, x_test, y_test)
            comparison.append({'model': name, 'accuracy': result['accuracy'], 'macro_f1': result['f1_macro'],
                               'best_params': params, 'cv_macro_f1': search_score, 'deployed': name == DEPLOYED})
            if name == DEPLOYED: deployed_model, deployed_params, deployed_result = model, params, result
        cv_f1 = None if fast else cross_validated_f1(deployed_model, x_train, y_train)
        deployed_result['cv_macro_f1_train'] = cv_f1
        plot_confusion(deployed_result['confusion_matrix'], key, root)
        joblib.dump(deployed_model, root / MODEL_FILES[key])
        all_metrics[key] = deployed_result
        per_language[key] = {
            'dataset': {**steps[key], 'train_rows': len(train_frame), 'test_rows': len(test_frame),
                        'class_distribution': {label: int((clean[key]['label'] == label).sum()) for label in LABELS}},
            'best_params': deployed_params, 'metrics': deployed_result, 'comparison': comparison,
            'top_terms': top_terms(deployed_model)}
        logging.info('%s | %s test accuracy %.4f macro-F1 %.4f', LANGUAGE_NAMES[key], DEPLOYED, deployed_result['accuracy'], deployed_result['f1_macro'])

    # Language detector: tells English from Roman Urdu for YouTube comments.
    detector = build_detector()
    x_det = [prepare_for_detection(t) for key in LANGUAGES for t in splits[key][0]['text']]
    y_det = [key for key in LANGUAGES for _ in range(len(splits[key][0]))]
    seed_x, seed_y = seed_training_data()
    detector.fit(x_det + seed_x, y_det + seed_y)
    detector_report = {'algorithm': 'Character and word TF-IDF with Logistic Regression', 'classes': list(detector.classes_)}
    x_test_det = [prepare_for_detection(t) for key in LANGUAGES for t in splits[key][1]['text']]
    y_test_det = [key for key in LANGUAGES for _ in range(len(splits[key][1]))]
    detector_report.update({'accuracy': float(accuracy_score(y_test_det, detector.predict(x_test_det))), 'test_samples': len(y_test_det)})
    joblib.dump(detector, root / DETECTOR_FILE)

    metadata = {'model_name': 'Comment Sentiment Classifier', 'model_version': MODEL_VERSION,
                'algorithm': 'TF-IDF + Linear SVM (LinearSVC)', 'class_labels': LABELS, 'languages': LANGUAGES,
                'training_date': datetime.now(timezone.utc).isoformat(), 'sklearn_version': sklearn.__version__,
                'artifacts': {**MODEL_FILES, 'language_detector': DETECTOR_FILE},
                'selection': {'deployed_model': DEPLOYED,
                              'strategy': 'Linear SVM is used in the app. Naive Bayes and Logistic Regression are trained on the same split for comparison. '
                                          'Each model picks its best setting with 3-fold cross-validation on training data only (macro-F1).'},
                'per_language': per_language, 'language_detector': detector_report}
    save_json(root / METADATA_FILE, metadata)
    save_json(root / 'reports/metrics.json', all_metrics)
    logging.info('Training finished.')
    return metadata


if __name__ == '__main__':
    run()
