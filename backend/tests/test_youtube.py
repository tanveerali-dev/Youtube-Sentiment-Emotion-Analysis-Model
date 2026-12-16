import httpx
import pytest
from app.services.youtube_service import YouTubeClient, YouTubeError, extract_video_id

VID = 'dQw4w9WgXcQ'


@pytest.mark.parametrize('value', [
    f'https://www.youtube.com/watch?v={VID}', f'https://youtu.be/{VID}', f'youtube.com/watch?v={VID}&t=30s',
    f'https://m.youtube.com/watch?v={VID}', f'https://www.youtube.com/shorts/{VID}', f'https://www.youtube.com/embed/{VID}',
    f'https://www.youtube.com/live/{VID}?feature=share', f'https://music.youtube.com/watch?v={VID}', f'  {VID}  '])
def test_extract_video_id(value):
    assert extract_video_id(value) == VID


@pytest.mark.parametrize('value', ['', 'hello', 'https://example.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/channel/UC123',
                                   'https://www.youtube.com/watch?v=short', 'https://youtu.be/'])
def test_invalid_links_are_rejected(value):
    with pytest.raises(YouTubeError) as error:
        extract_video_id(value)
    assert error.value.code == 'invalid_url'


def make_client(fake, key='SECRET_KEY'):
    return YouTubeClient(lambda: key, transport=httpx.MockTransport(fake))


def test_comments_follow_pages_and_respect_max(fake_youtube):
    client = make_client(fake_youtube)
    assert len(client.comments(VID, 500)) == 6
    assert len(client.comments(VID, 4)) == 4
    assert fake_youtube.requests[0].url.params['maxResults'] == '100'


def test_video_details(fake_youtube):
    video = make_client(fake_youtube).video(VID)
    assert video['title'] == 'Demo video' and video['total_comments'] == 42
    assert video['thumbnail'].endswith(f'{VID}/hqdefault.jpg')


@pytest.mark.parametrize('mode, status, code', [('comments_disabled', 422, 'comments_disabled'), ('quota', 429, 'quota_exceeded'),
                                                ('key_invalid', 503, 'key_invalid'), ('not_found', 404, 'video_not_found')])
def test_google_errors_become_clear_messages(fake_youtube, mode, status, code):
    fake_youtube.mode = mode
    with pytest.raises(YouTubeError) as error:
        client = make_client(fake_youtube)
        client.video(VID)
        client.comments(VID, 50)
    assert (error.value.status_code, error.value.code) == (status, code)
    assert 'SECRET_KEY' not in error.value.message


def test_missing_key(fake_youtube):
    with pytest.raises(YouTubeError) as error:
        make_client(fake_youtube, key='').video(VID)
    assert error.value.code == 'key_missing'


def test_network_failure_does_not_leak_key():
    def boom(request): raise httpx.ConnectError('failed for ' + str(request.url))
    with pytest.raises(YouTubeError) as error:
        YouTubeClient(lambda: 'SECRET_KEY', transport=httpx.MockTransport(boom)).video(VID)
    assert error.value.code == 'network' and 'SECRET_KEY' not in error.value.message
