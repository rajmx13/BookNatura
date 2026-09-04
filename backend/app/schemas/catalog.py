from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class CategoryResponse(BaseModel):
    id: int
    name: str
    slug: str
    parent_id: Optional[int] = None
    product_count: Optional[int] = 0

    class Config:
        from_attributes = True


class BrandResponse(BaseModel):
    id: int
    name: str
    normalized_name: Optional[str] = None
    product_count: Optional[int] = 0

    class Config:
        from_attributes = True


class LineResponse(BaseModel):
    id: int
    brand_id: int
    name: str
    normalized_name: Optional[str] = None
    product_count: Optional[int] = 0

    class Config:
        from_attributes = True


class CatalogResponse(BaseModel):
    id: int
    name: str
    cycle: Optional[str] = None
    year: Optional[int] = None
    url: Optional[str] = None
    product_count: Optional[int] = 0

    class Config:
        from_attributes = True
