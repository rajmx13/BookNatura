import pytest
from crawler.normalizer import ProductNormalizer


def test_remove_accents():
    raw = "Água de Colônia infantil Mamãe e Bebê"
    norm = ProductNormalizer.remove_accents(raw)
    assert "Agua de Colonia infantil Mamae e Bebe" in norm


def test_normalize_name():
    raw = "  ÁGUA DE COLÔNIA   Infantil  100ml   "
    norm = ProductNormalizer.normalize_name(raw)
    assert norm == "agua de colonia infantil 100 ml"


def test_extract_volume_and_unit():
    vol, unit = ProductNormalizer.extract_volume_and_unit("Perfume Natura 100 ml")
    assert vol == "100 ml"
    assert unit == "ml"

    vol_g, unit_g = ProductNormalizer.extract_volume_and_unit("Creme Facial 50g")
    assert vol_g == "50 g"
    assert unit_g == "g"


def test_clean_code():
    assert ProductNormalizer.clean_code("Cód. 92786") == "92786"
    assert ProductNormalizer.clean_code("Cod 133589 · Pág. 256") == "133589"
    assert ProductNormalizer.clean_code("invalid") is None


def test_parse_price():
    assert ProductNormalizer.parse_price("R$ 106,90") == 106.90
    assert ProductNormalizer.parse_price("R$ 1.250,00") == 1250.00
    assert ProductNormalizer.parse_price("58.90") == 58.90
    assert ProductNormalizer.parse_price("") is None
