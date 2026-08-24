"""
LocalNotebook — FastAPI entry point.
"""
from contextlib import asynccontextmanager
import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.db import init_db
from app.routers import notebooks, documents, chat
from app.services.foundry_client import FoundryClient


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    # Modelleri arka planda ısıt
    asyncio.create_task(FoundryClient.get_instance().ensure_models())
    yield


app = FastAPI(
    title="LocalNotebook API",
    description="Çevrimdışı RAG tabanlı ders notu asistanı — Microsoft Foundry Local ile",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Router'ları kaydet
app.include_router(notebooks.router)
app.include_router(documents.router)
app.include_router(chat.router)


@app.get("/health")
async def health_check():
    client = FoundryClient.get_instance()
    return {
        "status": "ok",
        "models_ready": client.is_ready(),
    }
