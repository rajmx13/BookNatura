import datetime
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, Float, DateTime, ForeignKey, JSON, Index
)
from sqlalchemy.orm import relationship
from database.connection import Base


class Brand(Base):
    __tablename__ = "brands"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    normalized_name = Column(String(255), index=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    lines = relationship("Line", back_populates="brand", cascade="all, delete-orphan")
    products = relationship("Product", back_populates="brand")
    catalogs = relationship("Catalog", back_populates="brand")


class Line(Base):
    __tablename__ = "lines"

    id = Column(Integer, primary_key=True, index=True)
    brand_id = Column(Integer, ForeignKey("brands.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    normalized_name = Column(String(255), index=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    brand = relationship("Brand", back_populates="lines")
    products = relationship("Product", back_populates="line")


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    slug = Column(String(255), unique=True, index=True)
    parent_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    parent = relationship("Category", remote_side=[id], backref="subcategories")
    products = relationship("Product", foreign_keys="Product.category_id", back_populates="category")


class ProductType(Base):
    __tablename__ = "product_types"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    slug = Column(String(100), unique=True, index=True)
    description = Column(Text, nullable=True)

    products = relationship("Product", back_populates="product_type")


class Source(Base):
    __tablename__ = "sources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    base_url = Column(String(500), nullable=False)
    products_url = Column(String(500), nullable=False)
    source_type = Column(String(50), default="web")
    active = Column(Boolean, default=True)
    configuration = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    catalogs = relationship("Catalog", back_populates="source")
    products = relationship("Product", back_populates="source")
    sessions = relationship("CrawlSession", back_populates="source")


class Catalog(Base):
    __tablename__ = "catalogs"

    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("sources.id"), nullable=False)
    brand_id = Column(Integer, ForeignKey("brands.id"), nullable=True)
    name = Column(String(255), nullable=False)
    cycle = Column(String(50), index=True)
    year = Column(Integer, index=True)
    catalog_number = Column(String(50), nullable=True)
    url = Column(String(500), nullable=True)
    publication_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    source = relationship("Source", back_populates="catalogs")
    brand = relationship("Brand", back_populates="catalogs")
    catalog_products = relationship("CatalogProduct", back_populates="catalog", cascade="all, delete-orphan")
    prices = relationship("Price", back_populates="catalog")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    product_code = Column(String(100), index=True, nullable=True)
    name_original = Column(Text, nullable=False)
    name_normalized = Column(Text, index=True, nullable=True)
    description = Column(Text, nullable=True)
    brand_id = Column(Integer, ForeignKey("brands.id"), nullable=True)
    line_id = Column(Integer, ForeignKey("lines.id"), nullable=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    subcategory_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    product_type_id = Column(Integer, ForeignKey("product_types.id"), nullable=True)
    volume = Column(String(100), nullable=True)
    unit = Column(String(50), nullable=True)
    target_audience = Column(String(100), nullable=True)
    gender = Column(String(50), nullable=True)
    is_kit = Column(Boolean, default=False, index=True)
    is_combo = Column(Boolean, default=False, index=True)
    is_gift = Column(Boolean, default=False, index=True)
    is_refill = Column(Boolean, default=False, index=True)
    is_promotion = Column(Boolean, default=False, index=True)
    is_launch = Column(Boolean, default=False, index=True)
    main_image_id = Column(Integer, nullable=True)
    source_id = Column(Integer, ForeignKey("sources.id"), nullable=True)
    source_url = Column(String(500), nullable=True)
    first_seen_at = Column(DateTime, default=datetime.datetime.utcnow)
    last_seen_at = Column(DateTime, default=datetime.datetime.utcnow)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    content_hash = Column(String(64), nullable=True)
    data_quality_score = Column(Integer, default=0, index=True)
    metadata_json = Column(JSON, nullable=True)
    status = Column(String(50), default="active", index=True)
    classification_confidence = Column(Float, default=1.0)
    classification_status = Column(String(50), default="automatic")

    brand = relationship("Brand", back_populates="products")
    line = relationship("Line", back_populates="products")
    category = relationship("Category", foreign_keys=[category_id], back_populates="products")
    subcategory = relationship("Category", foreign_keys=[subcategory_id])
    product_type = relationship("ProductType", back_populates="products")
    source = relationship("Source", back_populates="products")
    images = relationship("ProductImage", back_populates="product", cascade="all, delete-orphan")
    prices = relationship("Price", back_populates="product", cascade="all, delete-orphan")
    catalog_products = relationship("CatalogProduct", back_populates="product", cascade="all, delete-orphan")

    __table_args__ = (
        Index("idx_product_code_source", "product_code", "source_id"),
        Index("idx_product_quality", "data_quality_score"),
    )


class ProductImage(Base):
    __tablename__ = "product_images"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    image_url_original = Column(String(1000), nullable=False)
    local_path = Column(String(500), nullable=True)
    filename = Column(String(255), nullable=True)
    mime_type = Column(String(100), nullable=True)
    width = Column(Integer, nullable=True)
    height = Column(Integer, nullable=True)
    file_size = Column(Integer, nullable=True)
    sha256 = Column(String(64), index=True, nullable=True)
    is_main = Column(Boolean, default=False)
    download_status = Column(String(50), default="pending")  # pending, downloaded, failed
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    product = relationship("Product", back_populates="images")


class CatalogProduct(Base):
    __tablename__ = "catalog_products"

    id = Column(Integer, primary_key=True, index=True)
    catalog_id = Column(Integer, ForeignKey("catalogs.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    catalog_page = Column(String(50), nullable=True)
    position = Column(Integer, nullable=True)
    price = Column(Float, nullable=True)
    promotional_price = Column(Float, nullable=True)
    discount_percentage = Column(Float, nullable=True)
    offer_text = Column(String(255), nullable=True)
    is_featured = Column(Boolean, default=False)
    source_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    catalog = relationship("Catalog", back_populates="catalog_products")
    product = relationship("Product", back_populates="catalog_products")

    __table_args__ = (
        Index("idx_catalog_product_unique", "catalog_id", "product_id", unique=True),
    )


class Price(Base):
    __tablename__ = "prices"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    catalog_id = Column(Integer, ForeignKey("catalogs.id", ondelete="SET NULL"), nullable=True)
    price = Column(Float, nullable=True)
    promotional_price = Column(Float, nullable=True)
    discount_percentage = Column(Float, nullable=True)
    currency = Column(String(10), default="BRL")
    valid_from = Column(DateTime, nullable=True)
    valid_until = Column(DateTime, nullable=True)
    source_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    product = relationship("Product", back_populates="prices")
    catalog = relationship("Catalog", back_populates="prices")


class ClassificationRule(Base):
    __tablename__ = "classification_rules"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    field = Column(String(50), nullable=False)  # name, description, category
    operator = Column(String(50), nullable=False)  # contains, regex, equals, starts_with
    value = Column(String(255), nullable=False)
    result_type = Column(String(50), nullable=False)  # product_type, category, line, brand
    result_value = Column(String(255), nullable=False)
    priority = Column(Integer, default=100)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)


class CrawlSession(Base):
    __tablename__ = "crawl_sessions"

    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("sources.id"), nullable=False)
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    finished_at = Column(DateTime, nullable=True)
    status = Column(String(50), default="running")  # running, completed, paused, failed
    total_pages = Column(Integer, default=0)
    pages_processed = Column(Integer, default=0)
    products_found = Column(Integer, default=0)
    products_new = Column(Integer, default=0)
    products_updated = Column(Integer, default=0)
    products_duplicated = Column(Integer, default=0)
    images_found = Column(Integer, default=0)
    images_downloaded = Column(Integer, default=0)
    errors = Column(Integer, default=0)
    duration_seconds = Column(Float, default=0.0)

    source = relationship("Source", back_populates="sessions")
    pages = relationship("CrawlPage", back_populates="session", cascade="all, delete-orphan")
    errors_list = relationship("CrawlError", back_populates="session", cascade="all, delete-orphan")


class CrawlPage(Base):
    __tablename__ = "crawl_pages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("crawl_sessions.id", ondelete="CASCADE"), nullable=False)
    url = Column(String(500), nullable=False)
    page_number = Column(Integer, nullable=False)
    status = Column(String(50), default="pending")  # pending, completed, failed
    http_status = Column(Integer, nullable=True)
    products_found = Column(Integer, default=0)
    started_at = Column(DateTime, nullable=True)
    finished_at = Column(DateTime, nullable=True)
    error_message = Column(Text, nullable=True)
    content_hash = Column(String(64), nullable=True)

    session = relationship("CrawlSession", back_populates="pages")


class CrawlError(Base):
    __tablename__ = "crawl_errors"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("crawl_sessions.id", ondelete="CASCADE"), nullable=False)
    page_id = Column(Integer, ForeignKey("crawl_pages.id", ondelete="SET NULL"), nullable=True)
    url = Column(String(500), nullable=False)
    error_type = Column(String(100), nullable=False)
    message = Column(Text, nullable=False)
    stack_trace = Column(Text, nullable=True)
    retry_count = Column(Integer, default=0)
    resolved = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    session = relationship("CrawlSession", back_populates="errors_list")
