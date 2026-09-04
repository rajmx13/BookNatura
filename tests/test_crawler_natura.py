import os
import pytest
from crawler.sources.brcatalogos.natura import NaturaAdapter

FIXTURES_DIR = os.path.join(os.path.dirname(__file__), "fixtures", "brcatalogos")


def test_fixture_page_01_extraction():
    fixture_path = os.path.join(FIXTURES_DIR, "page_01.html")
    if not os.path.exists(fixture_path):
        pytest.skip("Fixture page_01.html not found")

    with open(fixture_path, "r", encoding="utf-8") as f:
        html = f.read()

    adapter = NaturaAdapter()
    products = adapter.parse_products(html)

    # Exactly 24 products per listing page
    assert len(products) == 24

    first = products[0]
    assert first["name_original"] != ""
    assert first["product_code"] is not None
    assert first["price"] is not None
    assert first["price"] > 0
    assert first["image_url"] is not None
    assert first["data_quality_score"] >= 70


def test_fixture_last_page_extraction():
    fixture_path = os.path.join(FIXTURES_DIR, "page_last.html")
    if not os.path.exists(fixture_path):
        pytest.skip("Fixture page_last.html not found")

    with open(fixture_path, "r", encoding="utf-8") as f:
        html = f.read()

    adapter = NaturaAdapter()
    products = adapter.parse_products(html)

    # Last page has 18 products
    assert len(products) == 18


def test_fixture_product_sample_details():
    fixture_path = os.path.join(FIXTURES_DIR, "product_sample.html")
    if not os.path.exists(fixture_path):
        pytest.skip("Fixture product_sample.html not found")

    with open(fixture_path, "r", encoding="utf-8") as f:
        html = f.read()

    adapter = NaturaAdapter()
    details = adapter.parse_product(html)

    assert details["name"] is not None
    assert details["sku"] == "92786"
    assert len(details["images"]) >= 1
    assert "description" in details
    assert len(details["history"]) >= 4
