import math
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, asc, func

from database.connection import get_db
from database.models import (
    Product, Brand, Line, Category, ProductType, Catalog, CatalogProduct, Price, ProductImage
)
from backend.app.schemas.product import (
    ProductListItemResponse, ProductDetailResponse, PaginatedProductsResponse,
    ImageResponse, CatalogAppearanceResponse, PriceHistoryResponse
)

router = APIRouter(prefix="/api", tags=["products"])


def map_product_to_list_item(p: Product) -> ProductListItemResponse:
    # Latest catalog appearance
    latest_cp = p.catalog_products[-1] if p.catalog_products else None
    main_img = next((img for img in p.images if img.is_main), p.images[0] if p.images else None)
    main_image_url = None
    if main_img:
        if main_img.local_path:
            main_image_url = main_img.local_path
        elif main_img.filename:
            main_image_url = f"/storage/products/{main_img.filename}"
        else:
            main_image_url = main_img.image_url_original

    return ProductListItemResponse(
        id=p.id,
        product_code=p.product_code,
        name_original=p.name_original,
        name_normalized=p.name_normalized,
        brand_name=p.brand.name if p.brand else None,
        line_name=p.line.name if p.line else None,
        category_name=p.category.name if p.category else None,
        product_type=p.product_type.slug if p.product_type else "produto",
        volume=p.volume,
        current_price=latest_cp.price if latest_cp else None,
        promotional_price=latest_cp.promotional_price if latest_cp else None,
        discount_percentage=latest_cp.discount_percentage if latest_cp else None,
        is_kit=p.is_kit,
        is_combo=p.is_combo,
        is_gift=p.is_gift,
        is_refill=p.is_refill,
        is_promotion=p.is_promotion,
        is_launch=p.is_launch,
        main_image_url=main_image_url,
        data_quality_score=p.data_quality_score or 0,
        cycle=latest_cp.catalog.cycle if (latest_cp and latest_cp.catalog) else None,
        catalog_page=latest_cp.catalog_page if latest_cp else None,
        status=p.status or "active"
    )


@router.get("/products", response_model=PaginatedProductsResponse)
def get_products(
    search: Optional[str] = Query(None, description="Search by name, code or description"),
    code: Optional[str] = Query(None, description="Exact product code"),
    category: Optional[str] = Query(None, description="Category name or slug"),
    subcategory: Optional[str] = Query(None, description="Subcategory slug"),
    brand: Optional[str] = Query(None, description="Brand name"),
    line: Optional[str] = Query(None, description="Line name"),
    product_type: Optional[str] = Query(None, description="Product type slug"),
    kit: Optional[bool] = Query(None, description="Is kit flag"),
    combo: Optional[bool] = Query(None, description="Is combo flag"),
    gift: Optional[bool] = Query(None, description="Is gift flag"),
    refill: Optional[bool] = Query(None, description="Is refill flag"),
    promotion: Optional[bool] = Query(None, description="Is promotion flag"),
    catalog: Optional[str] = Query(None, description="Catalog name"),
    cycle: Optional[str] = Query(None, description="Cycle string"),
    min_price: Optional[float] = Query(None, description="Minimum price"),
    max_price: Optional[float] = Query(None, description="Maximum price"),
    has_image: Optional[bool] = Query(None, description="Has product image"),
    quality: Optional[str] = Query(None, description="Filter quality: 'flagged' (<70) or 'high' (>=70)"),
    page: int = Query(1, ge=1),
    limit: int = Query(24, ge=1, le=100),
    sort: str = Query("name", description="Sort by: name, price, quality, code, date"),
    order: str = Query("asc", description="Sort order: asc, desc"),
    db: Session = Depends(get_db)
):
    query = db.query(Product)

    # Search filter
    if search:
        search_norm = search.lower().strip()
        query = query.filter(
            or_(
                Product.name_original.ilike(f"%{search}%"),
                Product.name_normalized.ilike(f"%{search_norm}%"),
                Product.product_code.ilike(f"%{search}%"),
                Product.description.ilike(f"%{search}%")
            )
        )

    if code:
        query = query.filter(Product.product_code == code.strip())

    if brand:
        query = query.join(Brand, Product.brand_id == Brand.id).filter(Brand.name.ilike(f"%{brand}%"))

    if line:
        query = query.join(Line, Product.line_id == Line.id).filter(Line.name.ilike(f"%{line}%"))

    if category:
        query = query.join(Category, Product.category_id == Category.id).filter(
            or_(Category.name.ilike(f"%{category}%"), Category.slug == category)
        )

    if product_type:
        query = query.join(ProductType, Product.product_type_id == ProductType.id).filter(ProductType.slug == product_type)

    if kit is not None:
        query = query.filter(Product.is_kit == kit)
    if combo is not None:
        query = query.filter(Product.is_combo == combo)
    if gift is not None:
        query = query.filter(Product.is_gift == gift)
    if refill is not None:
        query = query.filter(Product.is_refill == refill)
    if promotion is not None:
        query = query.filter(Product.is_promotion == promotion)

    if quality == "flagged":
        query = query.filter(Product.data_quality_score < 70)
    elif quality == "high":
        query = query.filter(Product.data_quality_score >= 70)

    if has_image is not None:
        if has_image:
            query = query.filter(Product.images.any())
        else:
            query = query.filter(~Product.images.any())

    # Cycle / Catalog filter
    if cycle or catalog:
        query = query.join(CatalogProduct, Product.id == CatalogProduct.product_id).join(Catalog, CatalogProduct.catalog_id == Catalog.id)
        if cycle:
            query = query.filter(Catalog.cycle == cycle)
        if catalog:
            query = query.filter(Catalog.name.ilike(f"%{catalog}%"))

    # Price range filter via catalog_products
    if min_price is not None or max_price is not None:
        if not (cycle or catalog):
            query = query.join(CatalogProduct, Product.id == CatalogProduct.product_id)
        if min_price is not None:
            query = query.filter(CatalogProduct.price >= min_price)
        if max_price is not None:
            query = query.filter(CatalogProduct.price <= max_price)

    # Sorting
    if sort == "price":
        # Sort by catalog_product price
        if not (cycle or catalog or min_price is not None or max_price is not None):
            query = query.outerjoin(CatalogProduct, Product.id == CatalogProduct.product_id)
        sort_col = CatalogProduct.price
    elif sort == "quality":
        sort_col = Product.data_quality_score
    elif sort == "code":
        sort_col = Product.product_code
    elif sort == "date":
        sort_col = Product.created_at
    else:
        sort_col = Product.name_original

    if order.lower() == "desc":
        query = query.order_by(desc(sort_col))
    else:
        query = query.order_by(asc(sort_col))

    total = query.distinct().count()
    total_pages = math.ceil(total / limit) if total > 0 else 1
    offset = (page - 1) * limit

    products = query.distinct().offset(offset).limit(limit).all()
    items = [map_product_to_list_item(p) for p in products]

    return PaginatedProductsResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages
    )


@router.get("/search")
def quick_search(q: str = Query(..., min_length=1), limit: int = 10, db: Session = Depends(get_db)):
    q_norm = q.lower().strip()
    products = db.query(Product).filter(
        or_(
            Product.name_original.ilike(f"%{q}%"),
            Product.name_normalized.ilike(f"%{q_norm}%"),
            Product.product_code.ilike(f"%{q}%")
        )
    ).limit(limit).all()
    return [map_product_to_list_item(p) for p in products]


@router.get("/products/{product_id}", response_model=ProductDetailResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")

    # Historical prices & stats
    prices_query = db.query(Price).filter(Price.product_id == p.id).all()
    all_prices = []
    effective_prices = []
    regular_prices = []
    for pr in prices_query:
        if pr.price and pr.price > 0:
            regular_prices.append(pr.price)
            all_prices.append(pr.price)
        if pr.promotional_price and pr.promotional_price > 0:
            effective_prices.append(pr.promotional_price)
            all_prices.append(pr.promotional_price)
        elif pr.price and pr.price > 0:
            effective_prices.append(pr.price)

    for cp in p.catalog_products:
        if cp.price and cp.price > 0:
            regular_prices.append(cp.price)
            all_prices.append(cp.price)
        if cp.promotional_price and cp.promotional_price > 0:
            effective_prices.append(cp.promotional_price)
            all_prices.append(cp.promotional_price)
        elif cp.price and cp.price > 0:
            effective_prices.append(cp.price)

    min_p = min(effective_prices) if effective_prices else (min(all_prices) if all_prices else None)
    max_p = max(regular_prices) if regular_prices else (max(all_prices) if all_prices else None)
    avg_p = round(sum(effective_prices) / len(effective_prices), 2) if effective_prices else (round(sum(all_prices) / len(all_prices), 2) if all_prices else None)

    # Latest price
    latest_cp = p.catalog_products[-1] if p.catalog_products else None

    # Images
    images = [
        ImageResponse(
            id=img.id,
            image_url_original=img.local_path or (f"/storage/products/{img.filename}" if img.filename else img.image_url_original),
            local_path=img.local_path,
            is_main=img.is_main,
            download_status=img.download_status
        )
        for img in p.images
    ]

    # Catalog Appearances
    appearances = [
        CatalogAppearanceResponse(
            id=cp.id,
            catalog_id=cp.catalog_id,
            catalog_name=cp.catalog.name if cp.catalog else "Catálogo",
            cycle=cp.catalog.cycle if cp.catalog else None,
            year=cp.catalog.year if cp.catalog else None,
            catalog_page=cp.catalog_page,
            price=cp.price,
            promotional_price=cp.promotional_price,
            discount_percentage=cp.discount_percentage
        )
        for cp in p.catalog_products
    ]

    # Price History
    price_history = [
        PriceHistoryResponse(
            id=pr.id,
            catalog_id=pr.catalog_id,
            catalog_name=pr.catalog.name if pr.catalog else None,
            price=pr.price,
            promotional_price=pr.promotional_price,
            discount_percentage=pr.discount_percentage,
            currency=pr.currency or "BRL",
            created_at=pr.created_at
        )
        for pr in prices_query
    ]

    # Related Products (Same line or same category, excluding self)
    related_query = db.query(Product).filter(Product.id != p.id)
    if p.line_id:
        related_query = related_query.filter(Product.line_id == p.line_id)
    elif p.category_id:
        related_query = related_query.filter(Product.category_id == p.category_id)
    related_prods = related_query.limit(6).all()
    related_items = [map_product_to_list_item(rp) for rp in related_prods]

    return ProductDetailResponse(
        id=p.id,
        product_code=p.product_code,
        name_original=p.name_original,
        name_normalized=p.name_normalized,
        description=p.description,
        brand_id=p.brand_id,
        brand_name=p.brand.name if p.brand else None,
        line_id=p.line_id,
        line_name=p.line.name if p.line else None,
        category_id=p.category_id,
        category_name=p.category.name if p.category else None,
        subcategory_id=p.subcategory_id,
        product_type_id=p.product_type_id,
        product_type=p.product_type.slug if p.product_type else "produto",
        volume=p.volume,
        unit=p.unit,
        is_kit=p.is_kit,
        is_combo=p.is_combo,
        is_gift=p.is_gift,
        is_refill=p.is_refill,
        is_promotion=p.is_promotion,
        is_launch=p.is_launch,
        current_price=latest_cp.price if latest_cp else None,
        promotional_price=latest_cp.promotional_price if latest_cp else None,
        discount_percentage=latest_cp.discount_percentage if latest_cp else None,
        min_historical_price=min_p,
        max_historical_price=max_p,
        avg_historical_price=avg_p,
        source_url=p.source_url,
        first_seen_at=p.first_seen_at,
        last_seen_at=p.last_seen_at,
        data_quality_score=p.data_quality_score or 0,
        classification_confidence=p.classification_confidence or 1.0,
        classification_status=p.classification_status or "automatic",
        images=images,
        catalog_appearances=appearances,
        price_history=price_history,
        related_products=related_items
    )


@router.get("/products/code/{code}", response_model=ProductDetailResponse)
def get_product_by_code(code: str, db: Session = Depends(get_db)):
    p = db.query(Product).filter(Product.product_code == code.strip()).first()
    if not p:
        raise HTTPException(status_code=404, detail=f"Product with code {code} not found")
    return get_product(p.id, db)
