import httpx
import pytest
from fastapi.testclient import TestClient
from app.main import create_app
from src.config import BASE

PAGE_1 = [
    ('c1', 'I absolutely love this video, thank you so much!', 12),
    ('c2', 'bohat zabardast video hai bhai', 3),
    ('c3', '\u06cc\u06c1 \u0648\u06cc\u0688\u06cc\u0648 \u0628\u06c1\u062a \u0627\u0686\u06be\u06cc \u06c1\u06d2', 0),
]
PAGE_2 = [
    ('c4', '\U0001F602\U0001F602\U0001F602', 1),
    ('c5', 'This is terrible and a waste of time', 0),
    ('c6', 'Ye video bakwas hai', 2),
]


def _thread(item):
    cid, text, likes = item
    return {'id': cid, 'snippet': {'topLevelComment': {'snippet': {'textDisplay': text, 'authorDisplayName': f'user_{cid}',
                                                                    'likeCount': likes, 'publishedAt': '2026-01-01T00:00:00Z'}}}}


class FakeYouTube:
    """Stands in for the YouTube Data API. `mode` picks which error (if any) to return."""
    def __init__(self):
        self.mode = 'ok'
        self.requests = []

    def error(self, status, reason, message='error'):
        return httpx.Response(status, json={'error': {'code': status, 'message': message, 'errors': [{'reason': reason}]}})

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        params = dict(request.url.params)
        if self.mode == 'key_invalid': return self.error(400, 'badRequest', 'API key not valid. Please pass a valid API key.')
        if self.mode == 'quota': return self.error(403, 'quotaExceeded')
        if request.url.path.endswith('/videos'):
            if self.mode == 'not_found': return httpx.Response(200, json={'items': []})
            return httpx.Response(200, json={'items': [{'snippet': {'title': 'Demo video', 'channelTitle': 'Demo channel'},
                                                        'statistics': {'commentCount': '42'}}]})
        if self.mode == 'comments_disabled': return self.error(403, 'commentsDisabled')
        if self.mode == 'empty': return httpx.Response(200, json={'items': []})
        if params.get('pageToken') == 'page2':
            return httpx.Response(200, json={'items': [_thread(i) for i in PAGE_2]})
        return httpx.Response(200, json={'items': [_thread(i) for i in PAGE_1], 'nextPageToken': 'page2'})


@pytest.fixture
def fake_youtube():
    return FakeYouTube()


@pytest.fixture
def client(fake_youtube, monkeypatch):
    monkeypatch.setenv('YOUTUBE_API_KEY', 'TEST_KEY_123')
    with TestClient(create_app(BASE, youtube_transport=httpx.MockTransport(fake_youtube))) as test_client:
        yield test_client
