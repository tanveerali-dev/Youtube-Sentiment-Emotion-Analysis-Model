import pytest

URL = {'url': 'https://youtu.be/dQw4w9WgXcQ'}


def test_health(client):
    body = client.get('/api/health').json()
    assert body['status'] == 'ok' and body['model_loaded'] and body['youtube_configured']


@pytest.mark.parametrize('language, text, label', [
    ('english', 'I love this so much, it is amazing!', 'Positive'),
    ('english', 'This is the worst thing ever, I hate it', 'Negative'),
    ('roman_urdu', 'bohat zabardast video hai', 'Positive'),
    ('roman_urdu', 'ye bakwas hai lanat', 'Negative')])
def test_predict_single_comment(client, language, text, label):
    body = client.post('/api/predict', json={'text': text, 'language': language}).json()
    assert body['label'] == label and body['language'] == language
    assert set(body['scores']) == {'Negative', 'Neutral', 'Positive'}
    assert sum(body['scores'].values()) == pytest.approx(100, abs=0.3)
    assert body['confidence'] == max(body['scores'].values())


@pytest.mark.parametrize('payload', [
    {'text': '', 'language': 'english'}, {'text': '   ', 'language': 'english'}, {'text': 'x' * 2001, 'language': 'english'},
    {'text': 'hello', 'language': 'urdu'}, {'text': 'hello', 'language': 'english', 'extra': 1}])
def test_predict_validation(client, payload):
    assert client.post('/api/predict', json=payload).status_code == 422


@pytest.mark.parametrize('text, language, label', [
    ('I love this so much, it is amazing!', 'english', 'Positive'),
    ('This is the worst thing ever, I hate it', 'english', 'Negative'),
    ('bohat zabardast video hai', 'roman_urdu', 'Positive'),
    ('ye bakwas hai lanat', 'roman_urdu', 'Negative')])
def test_predict_detects_the_language_by_itself(client, text, language, label):
    body = client.post('/api/predict', json={'text': text}).json()
    assert body['language'] == language and body['label'] == label
    assert body['language_scores'][language] > 75


def test_predict_handles_mixed_comments(client):
    body = client.post('/api/predict', json={'text': 'bhai this video is so good'}).json()
    assert body['language'] == 'mixed' and body['label'] in ('Negative', 'Neutral', 'Positive')
    assert sum(body['language_scores'].values()) == pytest.approx(100, abs=0.3)
    assert sum(body['scores'].values()) == pytest.approx(100, abs=0.5)
    assert body['confidence'] == max(body['scores'].values())


def test_predict_rejects_urdu_script_with_a_clear_message(client):
    response = client.post('/api/predict', json={'text': '\u06cc\u06c1 \u0648\u06cc\u0688\u06cc\u0648 \u0628\u06c1\u062a \u0627\u0686\u06be\u06cc \u06c1\u06d2'})
    assert response.status_code == 422 and 'Roman Urdu' in response.json()['detail']


def test_predict_unreadable_comment(client):
    assert client.post('/api/predict', json={'text': '12345 !!!', 'language': 'english'}).status_code == 422


def test_youtube_analyze_happy_path(client, fake_youtube):
    response = client.post('/api/youtube/analyze', json=URL)
    assert response.status_code == 200
    body = response.json()
    assert body['video']['title'] == 'Demo video'
    summary = body['summary']
    assert summary['fetched'] == 6 and summary['analyzed'] == 4
    assert summary['skipped'] == {'unsupported_script': 1, 'no_text': 1}
    assert sum(summary['counts'].values()) == 4
    assert sum(summary['percentages'].values()) == pytest.approx(100, abs=0.3)
    assert sum(body['by_language'][key]['analyzed'] for key in ('english', 'roman_urdu', 'mixed')) == 4
    assert body['by_language']['english']['analyzed'] >= 1 and body['by_language']['roman_urdu']['analyzed'] >= 1
    labels = {c['id']: c['label'] for c in body['comments']}
    assert labels['c1'] == 'Positive' and labels['c5'] == 'Negative'
    assert [c['id'] for c in body['comments']] == ['c1', 'c2', 'c5', 'c6']
    assert all(request.url.params['key'] == 'TEST_KEY_123' for request in fake_youtube.requests)


def test_youtube_replies_are_not_requested(client, fake_youtube):
    client.post('/api/youtube/analyze', json=URL)
    assert all('replies' not in r.url.params.get('part', '') for r in fake_youtube.requests)


@pytest.mark.parametrize('mode, status', [('comments_disabled', 422), ('quota', 429), ('key_invalid', 503), ('not_found', 404), ('empty', 422)])
def test_youtube_errors(client, fake_youtube, mode, status):
    fake_youtube.mode = mode
    response = client.post('/api/youtube/analyze', json=URL)
    assert response.status_code == status and 'TEST_KEY_123' not in response.text


@pytest.mark.parametrize('payload', [{'url': 'not a link'}, {'url': URL['url'], 'max_comments': 5}, {'url': URL['url'], 'max_comments': 501},
                                     {'url': URL['url'], 'order': 'random'}])
def test_youtube_validation(client, payload):
    assert client.post('/api/youtube/analyze', json=payload).status_code == 422


def test_youtube_without_key(client, monkeypatch):
    monkeypatch.setenv('YOUTUBE_API_KEY', '')
    assert client.get('/api/health').json()['youtube_configured'] is False
    response = client.post('/api/youtube/analyze', json=URL)
    assert response.status_code == 503 and 'YOUTUBE_API_KEY' in response.json()['detail']


def test_model_info_and_metrics(client):
    info = client.get('/api/model/info').json()
    assert info['class_labels'] == ['Negative', 'Neutral', 'Positive'] and info['selection']['deployed_model'] == 'Linear SVM'
    metrics = client.get('/api/model/metrics').json()
    english = metrics['languages']['english']
    assert len(english['comparison']) == 3 and sum(c['deployed'] for c in english['comparison']) == 1
    assert len(english['metrics']['confusion_matrix']) == 3
    assert 'fuck' not in str(metrics['languages']).lower()
    assert 'qmark' not in str(metrics['languages']['english']['top_terms'])
