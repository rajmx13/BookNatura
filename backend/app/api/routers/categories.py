from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from database.connection import get_db
from database.models import Category, Product
from backend.app.schemas.catalog import CategoryResponse

router = APIRouter(prefix="/api", tags=["categories"])


@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    cats = db.query(Category).all()
    results = []
    for c in cats:
        count = db.query(func.count(Product.id)).filter(Product.category_id == c.id).scalar()
        results.append(CategoryResponse(
            id=c.id,
            name=c.name,
            slug=c.slug,
            parent_id=c.parent_id,
            product_count=count or 0
        ))
    return sorted(results, key=lambda x: (x.product_count or 0), reverse=True)
