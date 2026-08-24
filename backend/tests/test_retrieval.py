"""
Retrieval servisi testleri — Foundry SDK gerektirmeyen saf fonksiyonlar.
"""
import sys, os
import unittest.mock
import pytest

# Foundry_local modülü yoksa mock et
sys.modules.setdefault('foundry_local', unittest.mock.MagicMock())
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.services.retrieval import cosine_similarity


def test_cosine_similarity_identical():
    v = [1.0, 0.0, 0.0]
    assert abs(cosine_similarity(v, v) - 1.0) < 1e-6


def test_cosine_similarity_orthogonal():
    a = [1.0, 0.0]
    b = [0.0, 1.0]
    assert abs(cosine_similarity(a, b)) < 1e-6


def test_cosine_similarity_zero_vector():
    a = [0.0, 0.0]
    b = [1.0, 2.0]
    assert cosine_similarity(a, b) == 0.0
