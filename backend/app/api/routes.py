from fastapi import APIRouter, HTTPException, Request
from app.schemas.prediction import (HealthResponse, MetricsResponse, ModelInfoResponse, PredictRequest, SentimentResult,
                                    YouTubeRequest, YouTubeResponse)
from app.services.analysis_service import analyze_comments
from app.services.youtube_service import YouTubeError, extract_video_id
from src.config import youtube_api_key
from src.language_detection import script_status

router = APIRouter(prefix='/api')


def _ready(request: Request):
    service = request.app.state.prediction
    if not service.ready:
        raise HTTPException(503, 'The models are not loaded. Run: python -m src.training_pipeline')
    return service


@router.get('/health', response_model=HealthResponse)
def health(request: Request):
    service = request.app.state.prediction
    return HealthResponse(status='ok' if service.ready else 'unavailable', model_loaded=service.ready,
                          youtube_configured=bool(youtube_api_key()), model_version=service.metadata.get('model_version'))


@router.post('/predict', response_model=SentimentResult)
def predict(payload: PredictRequest, request: Request):
    service = _ready(request)
    if payload.language == 'auto':
        status = script_status(payload.text)
        if status == 'unsupported':
            raise HTTPException(422, 'This comment is written in Urdu script or another script. Write it in English or in Roman Urdu (Urdu in English letters).')
        if status == 'no_letters':
            raise HTTPException(422, 'The model does not know any word in this comment. Try a sentence with a few words.')
        result = service.classify_auto([payload.text])[0]
    else:
        result = service.classify(payload.language, [payload.text])[0]
        if result is not None:
            result['language_scores'] = {payload.language: 100.0}
    if result is None:
        raise HTTPException(422, 'The model does not know any word in this comment. Try a sentence with a few words.')
    return result


@router.post('/youtube/analyze', response_model=YouTubeResponse)
def analyze_video(payload: YouTubeRequest, request: Request):
    service = _ready(request)
    client = request.app.state.youtube
    try:
        video_id = extract_video_id(payload.url)
        video = client.video(video_id)
        comments = client.comments(video_id, payload.max_comments, payload.order)
    except YouTubeError as error:
        raise HTTPException(error.status_code, error.message) from None
    if not comments:
        raise HTTPException(422, 'This video has no comments to analyze yet.')
    return {'video': video, **analyze_comments(service, comments)}


@router.get('/model/info', response_model=ModelInfoResponse)
def model_info(request: Request):
    return _ready(request).info()


@router.get('/model/metrics', response_model=MetricsResponse)
def model_metrics(request: Request):
    return _ready(request).metrics()
