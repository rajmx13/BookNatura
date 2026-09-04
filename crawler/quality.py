from typing import Dict, Any


class DataQualityScorer:
    """Calculates the data quality score for a product record based on completeness."""

    WEIGHTS = {
        "product_code": 20,
        "name": 20,
        "image": 15,
        "price": 15,
        "category": 10,
        "brand": 5,
        "line": 5,
        "description": 5,
        "catalog": 3,
        "catalog_page": 2,
    }

    @classmethod
    def calculate_score(cls, data: Dict[str, Any]) -> int:
        score = 0

        # Código = 20
        if data.get("product_code"):
            score += cls.WEIGHTS["product_code"]

        # Nome = 20
        if data.get("name_original") and len(str(data["name_original"]).strip()) > 2:
            score += cls.WEIGHTS["name"]

        # Imagem = 15
        if data.get("image_url") or data.get("images") or data.get("main_image_id"):
            score += cls.WEIGHTS["image"]

        # Preço = 15
        if data.get("price") is not None and data.get("price") > 0:
            score += cls.WEIGHTS["price"]

        # Categoria = 10
        if data.get("category") or data.get("category_id"):
            score += cls.WEIGHTS["category"]

        # Marca = 5
        if data.get("brand") or data.get("brand_id"):
            score += cls.WEIGHTS["brand"]

        # Linha = 5
        if data.get("line") or data.get("line_id"):
            score += cls.WEIGHTS["line"]

        # Descrição = 5
        if data.get("description") and len(str(data["description"]).strip()) > 10:
            score += cls.WEIGHTS["description"]

        # Catálogo = 3
        if data.get("catalog_name") or data.get("catalog_id") or data.get("cycle"):
            score += cls.WEIGHTS["catalog"]

        # Página = 2
        if data.get("catalog_page"):
            score += cls.WEIGHTS["catalog_page"]

        return min(100, max(0, score))

    @staticmethod
    def is_flagged_for_review(score: int) -> bool:
        return score < 70
