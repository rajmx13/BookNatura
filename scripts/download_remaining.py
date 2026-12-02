import os
import re
import urllib.parse
import hashlib
import requests
from bs4 import BeautifulSoup
import sqlite3

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DB_PATH = os.path.join(ROOT_DIR, "catalogador.db")
STORAGE_DIR = os.path.join(ROOT_DIR, "storage", "products")
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Referer": "https://brcatalogos.com.br/revista-natura/produtos"
}

conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()
cursor.execute("SELECT p.id, p.product_code, p.source_url FROM products p LEFT JOIN product_images i ON p.id = i.product_id WHERE i.download_status IS NULL OR i.download_status != 'downloaded'")
remaining = cursor.fetchall()
print(f"Remaining to process: {len(remaining)}")

for pid, code, source_url in remaining:
    if not source_url:
        continue
    try:
        r = requests.get(source_url, headers=HEADERS, timeout=12)
        if r.status_code == 200:
            soup = BeautifulSoup(r.text, "lxml")
            img = soup.select_one('[class*="ProductDetail"] img, img[src*="cdn.brcatalogos"], img[src*="_next/image"]')
            if img:
                src = img.get("src") or ""
                m = re.search(r'url=([^&]+)', src)
                cdn_url = urllib.parse.unquote(m.group(1)) if m else src
                img_r = requests.get(cdn_url, headers=HEADERS, timeout=10)
                if img_r.status_code == 200 and len(img_r.content) > 500:
                    filename = f"{pid}_{code}.webp"
                    file_path = os.path.join(STORAGE_DIR, filename)
                    with open(file_path, "wb") as f:
                        f.write(img_r.content)
                    sha256 = hashlib.sha256(img_r.content).hexdigest()
                    local_path = f"/storage/products/{filename}"
                    cursor.execute("""
                        UPDATE product_images
                        SET local_path = ?, filename = ?, file_size = ?, sha256 = ?, download_status = 'downloaded', image_url_original = ?, updated_at = datetime('now')
                        WHERE product_id = ?
                    """, (local_path, filename, len(img_r.content), sha256, cdn_url, pid))
                    print(f"Success for product {pid} ({code})!")
    except Exception as e:
        print(f"Error for {pid}: {e}")

conn.commit()
conn.close()
print("Finished remaining downloads.")
