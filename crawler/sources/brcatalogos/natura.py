import os
import re
import json
import time
import math
import hashlib
import urllib.parse
from datetime import datetime
from typing import List, Dict, Any, Optional, Tuple
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import requests
from sqlalchemy.orm import Session

from crawler.base import BaseCrawler
from crawler.normalizer import ProductNormalizer
from crawler.quality import DataQualityScorer
from crawler.classifier import RuleClassifier
from crawler.deduplicator import ProductDeduplicator
from database.models import (
    Product, Brand, Line, Category, ProductType, Catalog, CatalogProduct, Price, ProductImage
)


class NaturaAdapter(BaseCrawler):
    """Source adapter for BR Catálogos - Natura (brcatalogos.com.br/revista-natura/produtos)."""

    BASE_URL = "https://brcatalogos.com.br"
    PRODUCTS_URL = "https://brcatalogos.com.br/revista-natura/produtos"

    def __init__(self, source_id: int = 1, delay: float = 0.5, timeout: int = 30):
        super().__init__(source_id=source_id, base_url=self.BASE_URL, delay=delay, timeout=timeout)
        self.normalizer = ProductNormalizer()
        self.quality_scorer = DataQualityScorer()
        self.classifier = RuleClassifier()

    def discover_pages(self) -> int:
        """Discovers dynamic total pages from the live site."""
        try:
            resp = self.session.get(self.PRODUCTS_URL, timeout=self.timeout)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "lxml")

            # Strategy 1: Highest page link in navigation
            page_links = soup.select('nav[class*="pagination"] a[aria-label*="Página"]')
            max_page = 1
            for pl in page_links:
                txt = pl.get_text(strip=True)
                if txt.isdigit():
                    max_page = max(max_page, int(txt))
            if max_page > 1:
                return max_page

            # Strategy 2: Total product count / 24
            count_el = soup.select_one('[class*="resultCount"]')
            if count_el:
                m = re.search(r'(\d+)', count_el.get_text())
                if m:
                    total_prods = int(m.group(1))
                    return math.ceil(total_prods / 24)

            return 73  # Documented baseline if selectors change
        except Exception as e:
            print(f"Error discovering pages: {e}")
            return 73

    def fetch_page(self, page_number: int) -> str:
        """Fetches page HTML with delay and timeout."""
        if self.delay > 0:
            time.sleep(self.delay)
        url = self.PRODUCTS_URL if page_number == 1 else f"{self.PRODUCTS_URL}?page={page_number}"
        resp = self.session.get(url, timeout=self.timeout)
        resp.raise_for_status()
        return resp.text

    def parse_products(self, html_content: str) -> List[Dict[str, Any]]:
        """Extracts products from the listing HTML using documented selectors."""
        soup = BeautifulSoup(html_content, "lxml")
        card_elements = soup.select('a[class*="ProductSearchCard_card__"]')
        products = []

        for card in card_elements:
            try:
                # Name
                name = self.extract_name(card)
                if not name:
                    continue

                # URL
                href = card.get("href", "")
                full_url = urljoin(self.base_url, href)

                # Subtitle: code and catalog page
                card_sub = card.select_one('[class*="ProductSearchCard_cardSub__"]')
                sub_text = card_sub.get_text(strip=True) if card_sub else ""

                code = self.extract_product_code(card, href, sub_text)
                catalog_page = self.extract_page_number(sub_text)

                # Category / Cycle header
                card_cat = card.select_one('[class*="ProductSearchCard_cardCat__"]')
                cat_text = card_cat.get_text(strip=True) if card_cat else ""
                catalog_info = self.extract_catalog(cat_text)

                # Prices
                price_info = self.extract_price(card)

                # Image
                img_url = self.extract_image(card)

                raw_data = {
                    "name_original": name,
                    "source_url": full_url,
                    "product_code": code,
                    "catalog_page": catalog_page,
                    "catalog_name": catalog_info.get("catalog_name", "Revista Natura"),
                    "cycle": catalog_info.get("cycle"),
                    "year": catalog_info.get("year", datetime.now().year),
                    "price": price_info.get("price"),
                    "promotional_price": price_info.get("promotional_price"),
                    "discount_percentage": price_info.get("discount_percentage"),
                    "is_promotion": price_info.get("is_promotion", False),
                    "image_url": img_url,
                    "source_id": self.source_id
                }

                normalized = self.normalize_product(raw_data)
                products.append(normalized)
            except Exception as ex:
                print(f"Error parsing product card: {ex}")

        return products

    def parse_product(self, html_content: str) -> Dict[str, Any]:
        """Parses individual product detail page, extracting JSON-LD, description, and history."""
        soup = BeautifulSoup(html_content, "lxml")
        details: Dict[str, Any] = {
            "images": [],
            "history": [],
            "specifications": {}
        }

        # 1. JSON-LD Schema.org
        for s in soup.find_all("script", type="application/ld+json"):
            try:
                data = json.loads(s.get_text())
                if isinstance(data, list):
                    data = data[0] if data else {}
                if data.get("@type") == "Product":
                    details["name"] = data.get("name")
                    details["description"] = data.get("description")
                    details["sku"] = data.get("sku")
                    if "image" in data:
                        imgs = data["image"] if isinstance(data["image"], list) else [data["image"]]
                        details["images"].extend(imgs)
                    if "offers" in data:
                        offers = data["offers"]
                        details["offer_price"] = self.normalizer.parse_price(str(offers.get("price", "")))
                        details["price_currency"] = offers.get("priceCurrency", "BRL")
                        details["valid_from"] = offers.get("validFrom")
                        details["valid_until"] = offers.get("priceValidUntil")
            except Exception:
                pass

        # 2. Facts list (e.g. Tamanho/capacidade: 100 ml)
        for li in soup.select('[class*="factsList"] li'):
            txt = li.get_text(strip=True)
            if ":" in txt:
                k, v = txt.split(":", 1)
                details["specifications"][k.strip()] = v.strip()

        # 3. Price History Table
        history_table = soup.select_one('table[class*="priceHistoryTable"]')
        if history_table:
            for tr in history_table.select('tbody tr'):
                tds = tr.select('td')
                if len(tds) >= 3:
                    cat_name = tds[0].get_text(strip=True)
                    page_num = tds[1].get_text(strip=True)
                    price_cell = tds[2]

                    # Check for promo strikethrough vs normal
                    s_tag = price_cell.select_one('s')
                    strong_tag = price_cell.select_one('strong')

                    if s_tag and strong_tag:
                        orig = self.normalizer.parse_price(s_tag.get_text())
                        promo = self.normalizer.parse_price(strong_tag.get_text())
                    elif strong_tag:
                        orig = self.normalizer.parse_price(strong_tag.get_text())
                        promo = None
                    else:
                        orig = self.normalizer.parse_price(price_cell.get_text())
                        promo = None

                    details["history"].append({
                        "catalog_name": cat_name,
                        "catalog_page": page_num,
                        "price": orig,
                        "promotional_price": promo
                    })

        return details

    def extract_product_code(self, element: Any, href: str = "", sub_text: str = "") -> Optional[str]:
        if sub_text:
            m = re.search(r'C[óo]d\.?\s*(\d+)', sub_text, re.I)
            if m:
                return m.group(1)
        if href:
            m = re.search(r'-(\d{4,7})(?:[/?#]|$)', href)
            if m:
                return m.group(1)
        return None

    def extract_name(self, element: Any) -> str:
        title_el = element.select_one('[class*="ProductSearchCard_cardTitle__"]')
        if title_el:
            return title_el.get_text(strip=True)
        return element.get("title", "").strip()

    def extract_description(self, element: Any) -> Optional[str]:
        return None

    def extract_price(self, element: Any) -> Dict[str, Optional[float]]:
        price_de_el = element.select_one('[class*="ProductSearchCard_priceDe__"]')
        price_el = element.select_one('[class*="ProductSearchCard_price__"]:not([class*="priceDe"])')
        badge_el = element.select_one('[class*="ProductSearchCard_badgePromo__"]')

        if price_de_el and price_el:
            price_orig = self.normalizer.parse_price(price_de_el.get_text())
            price_promo = self.normalizer.parse_price(price_el.get_text())
            disc = None
            if price_orig and price_promo and price_orig > 0:
                disc = round(((price_orig - price_promo) / price_orig) * 100, 1)
            return {
                "price": price_orig,
                "promotional_price": price_promo,
                "discount_percentage": disc,
                "is_promotion": True
            }
        elif price_el:
            price_normal = self.normalizer.parse_price(price_el.get_text())
            is_promo = bool(badge_el)
            return {
                "price": price_normal,
                "promotional_price": None,
                "discount_percentage": None,
                "is_promotion": is_promo
            }
        return {"price": None, "promotional_price": None, "discount_percentage": None, "is_promotion": False}

    def extract_image(self, element: Any) -> Optional[str]:
        img = element.select_one('[class*="ProductSearchCard_cardImg__"] img')
        if not img:
            return None
        # Extract from src or srcset
        src = img.get("src")
        srcset = img.get("srcset")
        if srcset:
            # Pick highest resolution url
            parts = srcset.split(",")
            if parts:
                best = parts[-1].strip().split(" ")[0]
                if best.startswith("/_next/image?url="):
                    # Decode next.js image proxy url
                    m = re.search(r'url=([^&]+)', best)
                    if m:
                        img_url = urllib.parse.unquote(m.group(1))
                        return urljoin(self.base_url, img_url)
                return urljoin(self.base_url, best)
        if src:
            if src.startswith("/_next/image?url="):
                m = re.search(r'url=([^&]+)', src)
                if m:
                    img_url = urllib.parse.unquote(m.group(1))
                    return urljoin(self.base_url, img_url)
            return urljoin(self.base_url, src)
        return None

    def extract_category(self, element: Any) -> Optional[str]:
        return None

    def extract_catalog(self, text: str) -> Dict[str, Any]:
        cycle = None
        year = datetime.now().year
        m_cycle = re.search(r'Ciclo\s*(\d+)', text, re.I)
        if m_cycle:
            cycle = m_cycle.group(1)
        m_year = re.search(r'/(\d{4})', text)
        if m_year:
            year = int(m_year.group(1))
        return {
            "catalog_name": "Revista Natura",
            "cycle": cycle,
            "year": year
        }

    def extract_page_number(self, text: str) -> Optional[str]:
        m = re.search(r'P[áa]g\.?\s*(\d+)', text, re.I)
        return m.group(1) if m else None

    def normalize_product(self, raw_data: Dict[str, Any]) -> Dict[str, Any]:
        norm_name = self.normalizer.normalize_name(raw_data.get("name_original", ""))
        vol, unit = self.normalizer.extract_volume_and_unit(raw_data.get("name_original", ""))

        classified = self.classifier.classify(raw_data)

        merged = {**raw_data, **classified}
        merged["name_normalized"] = norm_name
        merged["volume"] = vol
        merged["unit"] = unit

        # Compute content hash
        hash_src = f"{raw_data.get('product_code')}|{norm_name}|{raw_data.get('price')}"
        merged["content_hash"] = self.compute_hash(hash_src)

        # Quality score
        score = self.quality_scorer.calculate_score(merged)
        merged["data_quality_score"] = score

        return merged

    def validate_product(self, product_data: Dict[str, Any]) -> bool:
        # Minimum requirement: Must have a name
        name = product_data.get("name_original")
        return bool(name and len(name.strip()) > 2)

    def save_product(self, db: Session, product_data: Dict[str, Any]) -> Tuple[Product, bool, bool]:
        """Saves or updates product ensuring deduplication, quality score, and catalog relationships."""
        if not self.validate_product(product_data):
            raise ValueError("Product validation failed: missing valid name.")

        brand = db.query(Brand).filter_by(name="Natura").first()
        if not brand:
            brand = Brand(name="Natura", normalized_name="natura")
            db.add(brand)
            db.flush()
        brand_id = brand.id

        # Line
        line_id = None
        if product_data.get("line"):
            line = db.query(Line).filter_by(brand_id=brand_id, name=product_data["line"]).first()
            if not line:
                line = Line(brand_id=brand_id, name=product_data["line"], normalized_name=product_data["line"].lower())
                db.add(line)
                db.flush()
            line_id = line.id

        # Category
        category_id = None
        if product_data.get("category"):
            cat_slug = self.normalizer.normalize_name(product_data["category"]).replace(" ", "-")
            cat = db.query(Category).filter_by(slug=cat_slug).first()
            if not cat:
                cat = Category(name=product_data["category"], slug=cat_slug)
                db.add(cat)
                db.flush()
            category_id = cat.id

        # Product Type
        type_slug = product_data.get("product_type", "produto")
        ptype = db.query(ProductType).filter_by(slug=type_slug).first()
        product_type_id = ptype.id if ptype else None

        # Deduplication check
        existing = ProductDeduplicator.find_existing_product(db, product_data, self.source_id)

        is_new = False
        is_updated = False

        if not existing:
            # Create new canonical product
            is_new = True
            product = Product(
                product_code=product_data.get("product_code"),
                name_original=product_data["name_original"],
                name_normalized=product_data.get("name_normalized"),
                description=product_data.get("description"),
                brand_id=brand_id,
                line_id=line_id,
                category_id=category_id,
                product_type_id=product_type_id,
                volume=product_data.get("volume"),
                unit=product_data.get("unit"),
                is_kit=product_data.get("is_kit", False),
                is_combo=product_data.get("is_combo", False),
                is_gift=product_data.get("is_gift", False),
                is_refill=product_data.get("is_refill", False),
                is_promotion=product_data.get("is_promotion", False),
                is_launch=product_data.get("is_launch", False),
                source_id=self.source_id,
                source_url=product_data.get("source_url"),
                content_hash=product_data.get("content_hash"),
                data_quality_score=product_data.get("data_quality_score", 0),
                classification_confidence=product_data.get("classification_confidence", 1.0),
                classification_status=product_data.get("classification_status", "automatic")
            )
            db.add(product)
            db.flush()
        else:
            product = existing
            # Update product attributes if newly enriched
            if not product.product_code and product_data.get("product_code"):
                product.product_code = product_data["product_code"]
                is_updated = True
            if not product.description and product_data.get("description"):
                product.description = product_data["description"]
                is_updated = True
            if not product.line_id and line_id:
                product.line_id = line_id
                is_updated = True
            if not product.category_id and category_id:
                product.category_id = category_id
                is_updated = True
            if product_data.get("data_quality_score", 0) > (product.data_quality_score or 0):
                product.data_quality_score = product_data["data_quality_score"]
                is_updated = True
            product.last_seen_at = datetime.utcnow()

        # Link Catalog & Appearance
        if product_data.get("cycle"):
            current_year = datetime.now().year
            cat_name = f"Revista Natura Ciclo {product_data['cycle']}/{product_data.get('year', current_year)}"
            catalog = db.query(Catalog).filter_by(
                source_id=self.source_id,
                cycle=str(product_data["cycle"]),
                year=product_data.get("year", current_year)
            ).first()

            if not catalog:
                catalog = Catalog(
                    source_id=self.source_id,
                    brand_id=brand_id,
                    name=cat_name,
                    cycle=str(product_data["cycle"]),
                    year=product_data.get("year", current_year),
                    url=product_data.get("source_url")
                )
                db.add(catalog)
                db.flush()

            # Check CatalogProduct appearance
            cat_prod = db.query(CatalogProduct).filter_by(
                catalog_id=catalog.id,
                product_id=product.id
            ).first()

            if not cat_prod:
                cat_prod = CatalogProduct(
                    catalog_id=catalog.id,
                    product_id=product.id,
                    catalog_page=str(product_data.get("catalog_page") or ""),
                    price=product_data.get("price"),
                    promotional_price=product_data.get("promotional_price"),
                    discount_percentage=product_data.get("discount_percentage"),
                    source_url=product_data.get("source_url")
                )
                db.add(cat_prod)
            else:
                cat_prod.price = product_data.get("price")
                cat_prod.promotional_price = product_data.get("promotional_price")
                cat_prod.discount_percentage = product_data.get("discount_percentage")

            # Record Price history
            db.add(Price(
                product_id=product.id,
                catalog_id=catalog.id,
                price=product_data.get("price"),
                promotional_price=product_data.get("promotional_price"),
                discount_percentage=product_data.get("discount_percentage"),
                source_url=product_data.get("source_url")
            ))

        # Handle Image
        if product_data.get("image_url"):
            existing_img = db.query(ProductImage).filter_by(
                product_id=product.id,
                image_url_original=product_data["image_url"]
            ).first()
            if not existing_img:
                img = ProductImage(
                    product_id=product.id,
                    image_url_original=product_data["image_url"],
                    is_main=True,
                    download_status="pending"
                )
                db.add(img)
                db.flush()
                product.main_image_id = img.id

        return product, is_new, is_updated

    def download_images(self, product_id: int, image_url: str, storage_path: str = "./storage/products", source_url: Optional[str] = None) -> Optional[str]:
        """Downloads product image locally and computes sha256 hash, refreshing expired tokens if necessary."""
        try:
            os.makedirs(storage_path, exist_ok=True)
            resp = self.session.get(image_url, timeout=self.timeout)
            
            # Se a imagem retornar erro (ex: 403, 404 devido à assinatura expirada) e tivermos a URL da página do produto, renova
            if resp.status_code != 200 and source_url:
                try:
                    page_resp = self.session.get(source_url, timeout=self.timeout)
                    if page_resp.status_code == 200:
                        soup = BeautifulSoup(page_resp.text, "lxml")
                        img_tag = soup.select_one('[class*="ProductSearchCard_cardImg__"] img, img[src*="cdn.brcatalogos"], img[src*="_next/image"]')
                        if img_tag:
                            src = img_tag.get("src") or ""
                            m = re.search(r'url=([^&]+)', src)
                            if m:
                                fresh_url = urllib.parse.unquote(m.group(1))
                                fresh_url = urljoin(self.base_url, fresh_url)
                                resp = self.session.get(fresh_url, timeout=self.timeout)
                except Exception as ex:
                    print(f"Erro ao renovar imagem para o produto {product_id}: {ex}")

            if resp.status_code == 200 and len(resp.content) > 500:
                sha256 = hashlib.sha256(resp.content).hexdigest()
                filename = f"{product_id}_{sha256[:10]}.webp"
                local_path = os.path.join(storage_path, filename)
                with open(local_path, "wb") as f:
                    f.write(resp.content)
                return local_path
        except Exception as e:
            print(f"Error downloading image {image_url}: {e}")
        return None
