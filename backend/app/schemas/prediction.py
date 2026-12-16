from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

Language = Literal['english', 'roman_urdu']
DetectedLanguage = Literal['english', 'roman_urdu', 'mixed']


class PredictRequest(BaseModel):
    model_config = ConfigDict(extra='forbid')
    text: str = Field(min_length=1, max_length=2000, description='One comment to analyze')
    # 'auto' (default): the app detects English, Roman Urdu or a mix. A fixed language is still accepted.
    language: Language | Literal['auto'] = 'auto'

    @field_validator('text')
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value.strip(): raise ValueError('Write a comment first')
        return value.strip()


class SentimentResult(BaseModel):
    language: DetectedLanguage
    language_scores: dict[str, float] = {}
    label: str
    confidence: float
    scores: dict[str, float]
    cleaned_text: str


class YouTubeRequest(BaseModel):
    model_config = ConfigDict(extra='forbid')
    url: str = Field(min_length=3, max_length=300)
    max_comments: int = Field(200, ge=10, le=500)
    order: Literal['relevance', 'time'] = 'relevance'


class VideoInfo(BaseModel):
    id: str
    url: str
    title: str
    channel: str
    thumbnail: str
    total_comments: int | None = None


class Breakdown(BaseModel):
    analyzed: int
    counts: dict[str, int]
    percentages: dict[str, float]


class Summary(Breakdown):
    fetched: int
    skipped: dict[str, int]
    dominant: str | None
    verdict: str
    net_score: float


class AnalyzedComment(BaseModel):
    id: str
    author: str
    text: str
    likes: int
    published_at: str | None
    language: DetectedLanguage
    label: str
    confidence: float


class YouTubeResponse(BaseModel):
    video: VideoInfo
    summary: Summary
    by_language: dict[str, Breakdown]
    comments: list[AnalyzedComment]


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    youtube_configured: bool
    model_version: str | None = None


class ModelInfoResponse(BaseModel):
    model_name: str
    model_version: str
    algorithm: str
    class_labels: list[str]
    languages: list[str]
    training_date: str
    sklearn_version: str
    selection: dict[str, Any]
    language_detector: dict[str, Any]
    datasets: dict[str, Any]


class MetricsResponse(BaseModel):
    class_labels: list[str]
    deployed_model: str
    languages: dict[str, Any]
    language_detector: dict[str, Any]
