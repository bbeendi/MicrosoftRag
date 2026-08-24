"""
Foundry Local SDK wrapper — embedding ve chat modelleri tek yerden yönetilir.
SDK v1.2.4 API'sine göre güncellenmiştir.
"""
import asyncio
import logging
import re
import time
from typing import List

from foundry_local_sdk import FoundryLocalManager, Configuration
from app.config import EMBEDDING_MODEL_ALIAS, CHAT_MODEL_ALIAS, TEMPERATURE, MAX_TOKENS

logger = logging.getLogger(__name__)

# SDK global singleton başlatma durumu
_manager_initialized = False

# "Operation was cancelled" retry ayarları
_MAX_RETRIES = 3
_RETRY_BASE_DELAY = 2.0   # saniye (her denemede 2x artar: 2s, 4s, 8s)


def _ensure_manager() -> FoundryLocalManager:
    """FoundryLocalManager singleton'ını başlat (ilk çağrıda)."""
    global _manager_initialized
    if not _manager_initialized:
        config = Configuration(app_name="LocalNotebook")
        FoundryLocalManager.initialize(config)
        _manager_initialized = True
    return FoundryLocalManager.instance


class FoundryClient:
    _instance: "FoundryClient | None" = None
    _ready = False

    def __init__(self):
        self._chat_model = None
        self._embedding_model = None

    @classmethod
    def get_instance(cls) -> "FoundryClient":
        if cls._instance is None:
            cls._instance = FoundryClient()
        return cls._instance

    async def ensure_models(self) -> None:
        """Modeller henüz yüklenmemişse başlat."""
        if self._ready:
            return
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, self._init_sync)

    def _init_sync(self) -> None:
        """Senkron başlatma — executor içinde çalışır."""
        manager = _ensure_manager()
        catalog = manager.catalog

        # Chat modeli
        chat_model = catalog.get_model(CHAT_MODEL_ALIAS)
        if chat_model is None:
            raise RuntimeError(
                f"Chat modeli '{CHAT_MODEL_ALIAS}' katalogda bulunamadı. "
                "Foundry Local'in çalıştığından emin olun."
            )
        if not chat_model.is_cached:
            logger.info(f"Chat modeli indiriliyor: {CHAT_MODEL_ALIAS}")
            chat_model.download()
        logger.info(f"Chat modeli yükleniyor: {CHAT_MODEL_ALIAS}")
        chat_model.load()
        # Büyük modeller yüklendikten sonra servis etmeye hazır olmaları için
        # kısa bir bekleme süresi gerekebilir
        time.sleep(2.0)
        self._chat_model = chat_model

        # Embedding modeli
        emb_model = catalog.get_model(EMBEDDING_MODEL_ALIAS)
        if emb_model is None:
            raise RuntimeError(
                f"Embedding modeli '{EMBEDDING_MODEL_ALIAS}' katalogda bulunamadı."
            )
        if not emb_model.is_cached:
            logger.info(f"Embedding modeli indiriliyor: {EMBEDDING_MODEL_ALIAS}")
            emb_model.download()
        emb_model.load()
        self._embedding_model = emb_model

        self._ready = True
        logger.info("Foundry modelleri hazır.")

    # ── Embedding ─────────────────────────────────────────────────
    async def embed(self, text: str) -> List[float]:
        """Tek metin için embedding vektörü döndür."""
        await self.ensure_models()
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._embed_sync, text)

    def _embed_sync(self, text: str) -> List[float]:
        if self._embedding_model is None:
            raise RuntimeError("Embedding modeli henüz başlatılmadı.")
        last_exc: Exception | None = None
        for attempt in range(1, _MAX_RETRIES + 1):
            try:
                client = self._embedding_model.get_embedding_client()
                response = client.generate_embedding(text)
                return response.data[0].embedding
            except Exception as exc:
                last_exc = exc
                if "cancelled" in str(exc).lower() and attempt < _MAX_RETRIES:
                    delay = _RETRY_BASE_DELAY * (2 ** (attempt - 1))
                    logger.warning(
                        f"Embedding isteği iptal edildi (deneme {attempt}/{_MAX_RETRIES}), "
                        f"{delay:.0f}s sonra tekrar deneniyor..."
                    )
                    time.sleep(delay)
                else:
                    break
        raise last_exc  # type: ignore[misc]

    # ── Chat ──────────────────────────────────────────────────────
    async def chat(self, system_prompt: str, user_message: str) -> str:
        """Sistem promptu ve kullanıcı mesajı ile chat tamamlama döndür."""
        await self.ensure_models()
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._chat_sync, system_prompt, user_message)

    def _chat_sync(self, system_prompt: str, user_message: str) -> str:
        if self._chat_model is None:
            raise RuntimeError("Chat modeli henüz başlatılmadı.")
        from foundry_local_sdk.openai import ChatClientSettings
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ]
        last_exc: Exception | None = None
        for attempt in range(1, _MAX_RETRIES + 1):
            try:
                client = self._chat_model.get_chat_client()
                client.settings = ChatClientSettings(temperature=TEMPERATURE, max_tokens=MAX_TOKENS)
                response = client.complete_chat(messages=messages)
                raw = response.choices[0].message.content
                return self._strip_think(raw)
            except Exception as exc:
                last_exc = exc
                if "cancelled" in str(exc).lower() and attempt < _MAX_RETRIES:
                    delay = _RETRY_BASE_DELAY * (2 ** (attempt - 1))
                    logger.warning(
                        f"Chat isteği iptal edildi (deneme {attempt}/{_MAX_RETRIES}), "
                        f"{delay:.0f}s sonra tekrar deneniyor..."
                    )
                    time.sleep(delay)
                else:
                    break
        raise last_exc  # type: ignore[misc]

    # ── Yardımcı ──────────────────────────────────────────────────
    @staticmethod
    def _strip_think(text: str) -> str:
        """Qwen3 gibi 'thinking' modellerin ürettiği <think>...</think>
        bloklarını cevaptan temizle ve sonucu boşluksuz döndür."""
        cleaned = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL)
        return cleaned.strip()

    # ── Health ────────────────────────────────────────────────────
    def is_ready(self) -> bool:
        return self._ready
