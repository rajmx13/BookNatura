from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from database.connection import get_db
from database.models import Catalog, CatalogProduct, Product
from backend.app.schemas.catalog import CatalogResponse

router = APIRouter(prefix="/api", tags=["catalogs"])


@router.get("/catalogs", response_model=List[CatalogResponse])
def get_catalogs(db: Session = Depends(get_db)):
    catalogs = db.query(Catalog).order_by(Catalog.year.desc(), Catalog.cycle.desc()).all()
    results = []
    for c in catalogs:
        count = db.query(func.count(CatalogProduct.id)).filter(CatalogProduct.catalog_id == c.id).scalar()
        results.append(CatalogResponse(
            id=c.id,
            name=c.name,
            cycle=c.cycle,
            year=c.year,
            url=c.url,
            product_count=count or 0
        ))
    return results


@router.get("/cycles")
def get_cycles(db: Session = Depends(get_db)):
    cycles = db.query(Catalog.cycle, Catalog.year, func.count(CatalogProduct.id))\
        .join(CatalogProduct, Catalog.id == CatalogProduct.catalog_id, isouter=True)\
        .group_by(Catalog.cycle, Catalog.year)\
        .order_by(Catalog.year.desc(), Catalog.cycle.desc())\
        .all()

    return [
        {"cycle": c[0], "year": c[1], "product_count": c[2]}
        for c in cycles if c[0]
    ]
