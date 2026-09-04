from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
import hashlib
import requests
from bs4 import BeautifulSoup


class BaseCrawler(ABC):
    """Abstract Base Crawler defining standardized lifecycle and extraction hooks."""

    def __init__(self, source_id: int, base_url: str, delay: float = 1.0, timeout: int = 30):
        self.source_id = source_id
        self.base_url = base_url
        self.delay = delay
        self.timeout = timeout
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        })

    @abstractmethod
    def discover_pages(self) -> int:
        """Discovers the total number of pages available on the source."""
        pass

    @abstractmethod
    def fetch_page(self, page_number: int) -> str:
        """Fetches the raw HTML content of a given page."""
        pass

    @abstractmethod
    def parse_products(self, html_content: str) -> List[Dict[str, Any]]:
        """Parses a listing page and returns a list of product dictionaries."""
        pass

    @abstractmethod
    def parse_product(self, html_content: str) -> Dict[str, Any]:
        """Parses an individual product page and returns enriched details."""
        pass

    @abstractmethod
    def extract_product_code(self, element: Any) -> Optional[str]:
        pass

    @abstractmethod
    def extract_name(self, element: Any) -> str:
        pass

    @abstractmethod
    def extract_description(self, element: Any) -> Optional[str]:
        pass

    @abstractmethod
    def extract_price(self, element: Any) -> Dict[str, Optional[float]]:
        pass

    @abstractmethod
    def extract_image(self, element: Any) -> Optional[str]:
        pass

    @abstractmethod
    def extract_category(self, element: Any) -> Optional[str]:
        pass

    @abstractmethod
    def extract_catalog(self, element: Any) -> Dict[str, Any]:
        pass

    @abstractmethod
    def extract_page_number(self, element: Any) -> Optional[str]:
        pass

    @abstractmethod
    def normalize_product(self, raw_data: Dict[str, Any]) -> Dict[str, Any]:
        pass

    @abstractmethod
    def validate_product(self, product_data: Dict[str, Any]) -> bool:
        pass

    @abstractmethod
    def save_product(self, db: Any, product_data: Dict[str, Any]) -> Any:
        pass

    @abstractmethod
    def download_images(self, product_id: int, image_url: str, storage_path: str) -> Optional[str]:
        pass

    @staticmethod
    def compute_hash(content: str) -> str:
        return hashlib.sha256(content.encode("utf-8")).hexdigest()
