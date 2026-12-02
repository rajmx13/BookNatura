import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def test_api_root():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["app"] == "Catalogador Inteligente"
    assert data["status"] == "online"


def test_api_products_pagination():
    response = client.get("/api/products?page=1&limit=10")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert len(data["items"]) <= 10


def test_api_statistics():
    response = client.get("/api/statistics")
    assert response.status_code == 200
    data = response.json()
    assert "total_products" in data
    assert data["total_products"] >= 0
    assert "average_quality_score" in data


def test_api_categories():
    response = client.get("/api/categories")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_api_crawler_status():
    response = client.get("/api/crawler/status")
    assert response.status_code == 200
    data = response.json()
    assert "is_running" in data


def test_api_export_csv():
    response = client.get("/api/export/products.csv")
    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    assert "Código" in response.text


def test_api_product_images():
    response = client.get("/api/products?limit=5")
    assert response.status_code == 200
    data = response.json()
    items = data.get("items", [])
    assert len(items) > 0
    images = [p["main_image_url"] for p in items if p.get("main_image_url")]
    assert len(images) > 0
    first_img = images[0]
    if first_img.startswith("/storage"):
        img_res = client.get(first_img)
        assert img_res.status_code == 200
        assert len(img_res.content) > 0

