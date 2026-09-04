from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class ImageResponse(BaseModel):
    id: int
    image_url_original: str
    local_path: Optional[str] = None
    is_main: bool = False
    download_status: str

    class Config:
        from_attributes = True


class CatalogAppearanceResponse(BaseModel):
    id: int
    catalog_id: int
    catalog_name: str
    cycle: Optional[str] = None
    year: Optional[int] = None
    catalog_page: Optional[str] = None
    price: Optional[float] = None
    promotional_price: Optional[float] = None
    discount_percentage: Optional[float] = None

    class Config:
        from_attributes = True


class PriceHistoryResponse(BaseModel):
    id: int
    catalog_id: Optional[int] = None
    catalog_name: Optional[str] = None
    price: Optional[float] = None
    promotional_price: Optional[float] = None
    discount_percentage: Optional[float] = None
    currency: str = "BRL"
    created_at: datetime

    class Config:
        from_attributes = True


class ProductListItemResponse(BaseModel):
    id: int
    product_code: Optional[str] = None
    name_original: str
    name_normalized: Optional[str] = None
    brand_name: Optional[str] = None
    line_name: Optional[str] = None
    category_name: Optional[str] = None
    product_type: Optional[str] = None
    volume: Optional[str] = None
    current_price: Optional[float] = None
    promotional_price: Optional[float] = None
    discount_percentage: Optional[float] = None
    is_kit: bool = False
    is_combo: bool = False
    is_gift: bool = False
    is_refill: bool = False
    is_promotion: bool = False
    is_launch: bool = False
    main_image_url: Optional[str] = None
    data_quality_score: int
    cycle: Optional[str] = None
    catalog_page: Optional[str] = None
    status: str

    class Config:
        from_attributes = True


class ProductDetailResponse(BaseModel):
    id: int
    product_code: Optional[str] = None
    name_original: str
    name_normalized: Optional[str] = None
    description: Optional[str] = None
    brand_id: Optional[int] = None
    brand_name: Optional[str] = None
    line_id: Optional[int] = None
    line_name: Optional[str] = None
    category_id: Optional[int] = None
    category_name: Optional[str] = None
    subcategory_id: Optional[int] = None
    product_type_id: Optional[int] = None
    product_type: Optional[str] = None
    volume: Optional[str] = None
    unit: Optional[str] = None
    is_kit: bool = False
    is_combo: bool = False
    is_gift: bool = False
    is_refill: bool = False
    is_promotion: bool = False
    is_launch: bool = False
    current_price: Optional[float] = None
    promotional_price: Optional[float] = None
    discount_percentage: Optional[float] = None
    min_historical_price: Optional[float] = None
    max_historical_price: Optional[float] = None
    avg_historical_price: Optional[float] = None
    source_url: Optional[str] = None
    first_seen_at: Optional[datetime] = None
    last_seen_at: Optional[datetime] = None
    data_quality_score: int
    classification_confidence: float
    classification_status: str
    images: List[ImageResponse] = []
    catalog_appearances: List[CatalogAppearanceResponse] = []
    price_history: List[PriceHistoryResponse] = []
    related_products: List[ProductListItemResponse] = []

    class Config:
        from_attributes = True


class PaginatedProductsResponse(BaseModel):
    items: List[ProductListItemResponse]
    total: int
    page: int
    limit: int
    total_pages: int
