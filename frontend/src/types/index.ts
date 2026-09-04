export interface ProductListItem {
  id: number;
  product_code?: string;
  name_original: string;
  name_normalized?: string;
  brand_name?: string;
  line_name?: string;
  category_name?: string;
  product_type?: string;
  volume?: string;
  current_price?: number;
  promotional_price?: number;
  discount_percentage?: number;
  is_kit: boolean;
  is_combo: boolean;
  is_gift: boolean;
  is_refill: boolean;
  is_promotion: boolean;
  is_launch: boolean;
  main_image_url?: string;
  data_quality_score: number;
  cycle?: string;
  catalog_page?: string;
  status: string;
}

export interface CatalogAppearance {
  id: number;
  catalog_id: number;
  catalog_name: string;
  cycle?: string;
  year?: number;
  catalog_page?: string;
  price?: number;
  promotional_price?: number;
  discount_percentage?: number;
}

export interface PriceHistory {
  id: number;
  catalog_id?: number;
  catalog_name?: string;
  price?: number;
  promotional_price?: number;
  discount_percentage?: number;
  currency: string;
  created_at: string;
}

export interface ProductDetail extends ProductListItem {
  description?: string;
  brand_id?: number;
  line_id?: number;
  category_id?: number;
  subcategory_id?: number;
  product_type_id?: number;
  unit?: string;
  min_historical_price?: number;
  max_historical_price?: number;
  avg_historical_price?: number;
  source_url?: string;
  first_seen_at?: string;
  last_seen_at?: string;
  classification_confidence: number;
  classification_status: string;
  images: {
    id: number;
    image_url_original: string;
    local_path?: string;
    is_main: boolean;
    download_status: string;
  }[];
  catalog_appearances: CatalogAppearance[];
  price_history: PriceHistory[];
  related_products: ProductListItem[];
}

export interface PaginatedProducts {
  items: ProductListItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface StatisticsData {
  total_products: number;
  total_kits: number;
  total_combos: number;
  total_gifts: number;
  total_refills: number;
  total_promotions: number;
  total_launches: number;
  total_categories: number;
  total_brands: number;
  total_lines: number;
  total_catalogs: number;
  average_quality_score: number;
  quality_high_count: number;
  quality_flagged_count: number;
  products_with_images_count: number;
  categories_distribution: { name: string; count: number }[];
  lines_distribution: { name: string; count: number }[];
  latest_crawl?: {
    session_id: number;
    started_at: string;
    finished_at?: string;
    status: string;
    products_found: number;
    products_new: number;
    products_updated: number;
    products_duplicated: number;
    errors: number;
  };
}

export interface CrawlerStatus {
  is_running: boolean;
  current_session_id?: number;
  total_pages: number;
  pages_processed: number;
  progress_percentage: number;
  products_found: number;
  products_new: number;
  products_updated: number;
  products_duplicated: number;
  images_found: number;
  images_downloaded: number;
  errors: number;
  duration_seconds: number;
}
