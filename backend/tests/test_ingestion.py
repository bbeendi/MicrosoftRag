"""
Ingestion servisi testleri — Foundry SDK gerektirmeyen saf fonksiyonlar.
"""
import sys, os
import struct
import pytest

# Foundry_local modülü yoksa mock et
import unittest.mock
sys.modules.setdefault('foundry_local', unittest.mock.MagicMock())

# sys.path ayarla
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.services.ingestion import chunk_text, extract_text_plain, embedding_to_blob, blob_to_embedding


def test_chunk_text_basic():
    text = "Birinci paragraf.\n\nİkinci paragraf.\n\nÜçüncü paragraf."
    chunks = chunk_text(text, page_number=1)
    assert len(chunks) >= 1
    for content, page in chunks:
        assert isinstance(content, str)
        assert len(content) > 0
        assert page == 1


def test_chunk_text_long():
    """Çok uzun paragraf birden fazla chunk'a bölünmeli."""
    long_para = "X" * 2000
    chunks = chunk_text(long_para, page_number=2)
    assert len(chunks) >= 2


def test_extract_text_plain():
    sample = b"Hello\nWorld"
    pages = extract_text_plain(sample)
    assert len(pages) == 1
    assert "Hello" in pages[0][0]


def test_embedding_blob_roundtrip():
    vector = [0.1, 0.2, 0.3, 0.4]
    blob = embedding_to_blob(vector)
    recovered = blob_to_embedding(blob)
    assert len(recovered) == len(vector)
    for a, b in zip(vector, recovered):
        assert abs(a - b) < 1e-6
