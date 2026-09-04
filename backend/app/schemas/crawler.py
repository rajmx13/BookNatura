from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class CrawlStatusResponse(BaseModel):
    is_running: bool
    current_session_id: Optional[int] = None
    total_pages: int = 0
    pages_processed: int = 0
    progress_percentage: float = 0.0
    products_found: int = 0
    products_new: int = 0
    products_updated: int = 0
    products_duplicated: int = 0
    images_found: int = 0
    images_downloaded: int = 0
    errors: int = 0
    duration_seconds: float = 0.0


class CrawlSessionResponse(BaseModel):
    id: int
    source_id: int
    started_at: datetime
    finished_at: Optional[datetime] = None
    status: str
    total_pages: int
    pages_processed: int
    products_found: int
    products_new: int
    products_updated: int
    products_duplicated: int
    images_found: int
    images_downloaded: int
    errors: int
    duration_seconds: float

    class Config:
        from_attributes = True


class CrawlErrorResponse(BaseModel):
    id: int
    session_id: int
    page_id: Optional[int] = None
    url: str
    error_type: str
    message: str
    retry_count: int
    resolved: bool
    created_at: datetime

    class Config:
        from_attributes = True
