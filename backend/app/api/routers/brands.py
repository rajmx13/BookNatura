from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from database.connection import get_db
from database.models import Brand, Line, Product
from backend.app.schemas.catalog import BrandResponse, LineResponse

router = APIRouter(prefix="/api", tags=["brands"])


@router.get("/brands", response_model=List[BrandResponse])
def get_brands(db: Session = Depends(get_db)):
    brands = db.query(Brand).all()
    results = []
    for b in brands:
        count = db.query(func.count(Product.id)).filter(Product.brand_id == b.id).scalar()
        results.append(BrandResponse(
            id=b.id,
            name=b.name,
            normalized_name=b.normalized_name,
            product_count=count or 0
        ))
    return results


@router.get("/lines", response_model=List[LineResponse])
def get_lines(db: Session = Depends(get_db)):
    lines = db.query(Line).all()
    results = []
    for line in lines:
        count = db.query(func.count(Product.id)).filter(Product.line_id == line.id).scalar()
        results.append(LineResponse(
            id=line.id,
            brand_id=line.brand_id,
            name=line.name,
            normalized_name=line.normalized_name,
            product_count=count or 0
        ))
    return sorted(results, key=lambda x: (x.product_count or 0), reverse=True)
