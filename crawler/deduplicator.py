from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from database.models import Product


class ProductDeduplicator:
    """Finds existing canonical product based on the priority hierarchy defined in Section 26."""

    @staticmethod
    def find_existing_product(db: Session, product_data: Dict[str, Any], source_id: int) -> Optional[Product]:
        code = product_data.get("product_code")
        source_url = product_data.get("source_url")
        name_normalized = product_data.get("name_normalized")
        content_hash = product_data.get("content_hash")

        # 1. Deduplication by Product Code (Highest Priority)
        if code:
            existing_by_code = db.query(Product).filter(
                Product.source_id == source_id,
                Product.product_code == str(code).strip()
            ).first()
            if existing_by_code:
                return existing_by_code

        # 2. Deduplication by exact Source URL
        if source_url:
            existing_by_url = db.query(Product).filter(
                Product.source_url == source_url
            ).first()
            if existing_by_url:
                return existing_by_url

        # 3. Deduplication by Normalized Name and Volume
        if name_normalized:
            query = db.query(Product).filter(
                Product.source_id == source_id,
                Product.name_normalized == name_normalized
            )
            vol = product_data.get("volume")
            if vol:
                query = query.filter(Product.volume == vol)
            existing_by_name = query.first()
            if existing_by_name:
                return existing_by_name

        # 4. Deduplication by Content Hash
        if content_hash:
            existing_by_hash = db.query(Product).filter(
                Product.content_hash == content_hash
            ).first()
            if existing_by_hash:
                return existing_by_hash

        return None
