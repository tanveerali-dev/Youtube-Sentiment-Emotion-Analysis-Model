import re
from urllib.parse import parse_qs, urlparse
import httpx

API = 'https://www.googleapis.com/youtube/v3'
VIDEO_ID = re.compile(r'^[A-Za-z0-9_-]{11}$')


class YouTubeError(Exception):
    """An error that is safe to show to the user (never contains the API key)."""
    def __init__(self, status_code: int, message: str, code: str):
        super().__init__(message)
        self.status_code, self.message, self.code = status_code, message, code


def extract_video_id(value: str) -> str:
    """Accept watch, youtu.be, shorts, embed and live links, or a bare 11-character video id."""
    value = value.strip()
    candidate = ''
    if VIDEO_ID.match(value):
        candidate = value
    else:
        parsed = urlparse(value if '://' in value else 'https://' + value)
        host = (parsed.hostname or '').lower()
        parts = [p for p in parsed.path.split('/') if p]
        if host == 'youtu.be' and parts:
            candidate = parts[0]
        elif host == 'youtube.com' or host.endswith('.youtube.com') or host == 'youtube-nocookie.com':
            if parsed.path == '/watch': candidate = parse_qs(parsed.query).get('v', [''])[0]
            elif len(parts) >= 2 and parts[0] in ('shorts', 'embed', 'live', 'v'): candidate = parts[1]
    if not VIDEO_ID.match(candidate):
        raise YouTubeError(422, 'That does not look like a YouTube video link. Paste the address of one video.', 'invalid_url')
    return candidate


def _raise_for_response(response: httpx.Response) -> None:
    if response.status_code == 200: return
    try:
        error = response.json().get('error', {})
        reason = (error.get('errors') or [{}])[0].get('reason', '')
        message = str(error.get('message', ''))
    except ValueError:
        reason, message = '', ''
    if reason == 'commentsDisabled':
        raise YouTubeError(422, 'Comments are turned off for this video.', 'comments_disabled')
    if reason in ('quotaExceeded', 'dailyLimitExceeded', 'rateLimitExceeded'):
        raise YouTubeError(429, 'The daily YouTube API quota is used up. Try again tomorrow or use another API key.', 'quota_exceeded')
    if reason in ('keyInvalid', 'keyExpired') or 'API key not valid' in message:
        raise YouTubeError(503, 'YouTube rejected the API key. Check YOUTUBE_API_KEY in backend/.env.', 'key_invalid')
    if reason in ('accessNotConfigured', 'ipRefererBlocked', 'forbidden') and response.status_code == 403:
        raise YouTubeError(503, 'This API key cannot use YouTube Data API v3. Enable the API in your Google Cloud project.', 'api_not_enabled')
    if reason in ('videoNotFound', 'notFound') or response.status_code == 404:
        raise YouTubeError(404, 'Video not found. It may be private, deleted or the link is wrong.', 'video_not_found')
    raise YouTubeError(502, f'YouTube returned an unexpected error (HTTP {response.status_code}).', 'upstream_error')


class YouTubeClient:
    def __init__(self, api_key_getter, transport=None, timeout=20.0):
        self._get_key, self._transport, self._timeout = api_key_getter, transport, timeout

    def _get(self, path: str, params: dict) -> dict:
        key = self._get_key()
        if not key:
            raise YouTubeError(503, 'The YouTube API key is not set. Add YOUTUBE_API_KEY to backend/.env and restart the server.', 'key_missing')
        try:
            with httpx.Client(transport=self._transport, timeout=self._timeout) as client:
                response = client.get(f'{API}/{path}', params={**params, 'key': key})
        except httpx.TimeoutException:
            raise YouTubeError(504, 'YouTube took too long to answer. Try again.', 'timeout') from None
        except httpx.HTTPError:
            raise YouTubeError(502, 'Could not reach YouTube. Check your internet connection.', 'network') from None
        _raise_for_response(response)
        return response.json()

    def video(self, video_id: str) -> dict:
        data = self._get('videos', {'part': 'snippet,statistics', 'id': video_id})
        items = data.get('items') or []
        if not items: raise YouTubeError(404, 'Video not found. It may be private, deleted or the link is wrong.', 'video_not_found')
        snippet, stats = items[0].get('snippet', {}), items[0].get('statistics', {})
        total = stats.get('commentCount')
        return {'id': video_id, 'url': f'https://www.youtube.com/watch?v={video_id}', 'title': snippet.get('title', 'Untitled video'),
                'channel': snippet.get('channelTitle', ''), 'thumbnail': f'https://i.ytimg.com/vi/{video_id}/hqdefault.jpg',
                'total_comments': int(total) if total is not None and str(total).isdigit() else None}

    def comments(self, video_id: str, max_comments: int, order: str = 'relevance') -> list[dict]:
        """Top-level comments only (replies are not fetched)."""
        collected, page_token = [], None
        while len(collected) < max_comments:
            params = {'part': 'snippet', 'videoId': video_id, 'maxResults': min(100, max_comments - len(collected)),
                      'order': order, 'textFormat': 'plainText'}
            if page_token: params['pageToken'] = page_token
            data = self._get('commentThreads', params)
            for item in data.get('items', []):
                snippet = item.get('snippet', {}).get('topLevelComment', {}).get('snippet', {})
                text = snippet.get('textDisplay') or snippet.get('textOriginal') or ''
                if not text.strip(): continue
                collected.append({'id': item.get('id', ''), 'author': snippet.get('authorDisplayName', 'Unknown'), 'text': text,
                                  'likes': int(snippet.get('likeCount', 0) or 0), 'published_at': snippet.get('publishedAt')})
            page_token = data.get('nextPageToken')
            if not page_token: break
        return collected[:max_comments]
