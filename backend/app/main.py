import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import router
from app.services.prediction_service import PredictionService
from app.services.youtube_service import YouTubeClient
from src.config import ROOT, youtube_api_key

# httpx logs full request URLs at INFO level, and the YouTube API key is part of the URL.
logging.getLogger('httpx').setLevel(logging.WARNING)


def create_app(root=ROOT, youtube_transport=None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.prediction = PredictionService(root).load()
        app.state.youtube = YouTubeClient(youtube_api_key, transport=youtube_transport)
        yield

    app = FastAPI(title='Comment Sentiment API', version='1.0.0', lifespan=lifespan)
    origins = [o.strip() for o in os.getenv('CORS_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173').split(',') if o.strip()]
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=['GET', 'POST'], allow_headers=['Content-Type'])
    app.include_router(router)
    return app


app = create_app()
