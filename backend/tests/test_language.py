import joblib
import pytest
from src.config import BASE, DETECTOR_FILE
from src.language_detection import detect, script_share, script_status


@pytest.fixture(scope='module')
def detector():
    return joblib.load(BASE / DETECTOR_FILE)


def test_script_status():
    assert script_status('Great video bro') == 'ok'
    assert script_status('\U0001F602\U0001F602 123') == 'no_letters'
    assert script_status('\u06cc\u06c1 \u0648\u06cc\u0688\u06cc\u0648 \u0628\u06c1\u062a \u0627\u0686\u06be\u06cc') == 'unsupported'
    assert script_share('bohat acha hai') == 1.0


@pytest.mark.parametrize('text', ['Anyone here from TikTok?', 'the editing is terrible', 'amazing job man', 'worst video ever'])
def test_english_comments(detector, text):
    assert detect(detector, [text])[0][0] == 'english'


@pytest.mark.parametrize('text', ['bhai ye bohat zabardast hai', 'mazaa aa gaya', 'agla part kab aye ga', 'bohat acha laga'])
def test_roman_urdu_comments(detector, text):
    assert detect(detector, [text])[0][0] == 'roman_urdu'


def test_blend_rule_for_mixed_comments():
    from app.services.prediction_service import MIXED_BELOW
    assert 0.5 < MIXED_BELOW < 0.9
