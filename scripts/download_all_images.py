import os
import sys
import re
import hashlib
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
import requests
from bs4 import BeautifulSoup
import sqlite3

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DB_PATH = os.path.join(ROOT_DIR, "catalogador.db")
STORAGE_DIR = os.path.join(ROOT_DIR, "storage", "products")
os.makedirs(STORAGE_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Referer": "https://brcatalogos.com.br/revista-natura/produtos"
}


def fetch_page_items(page_num: int):
    url = f"https://brcatalogos.com.br/revista-natura/produtos?page={page_num}"
    try:
        resp = requests.get(url, headers=HEADERS, timeout=15)
        if resp.status_code != 200:
            return page_num, []
        soup = BeautifulSoup(resp.text, "lxml")
        cards = soup.select('a[class*="ProductSearchCard_card__"]')
        items = []
        for card in cards:
            img_tag = card.select_one('[class*="ProductSearchCard_cardImg__"] img')
            sub_tag = card.select_one('[class*="ProductSearchCard_cardSub__"]')
            sub_text = sub_tag.get_text(strip=True) if sub_tag else ""
            code_m = re.search(r'C[óo]d\.?\s*(\d+)', sub_text, re.I)
            code = code_m.group(1) if code_m else None
            
            href = card.get("href", "")
            if not code and href:
                m_href = re.search(r'-(\d{4,7})(?:[/?#]|$)', href)
                if m_href:
                    code = m_href.group(1)
            
            src = img_tag.get("src") if img_tag else None
            cdn_url = None
            if src:
                m = re.search(r'url=([^&]+)', src)
                if m:
                    cdn_url = urllib.parse.unquote(m.group(1))
                elif src.startswith("http"):
                    cdn_url = src

            if code and cdn_url:
                items.append({
                    "code": code,
                    "cdn_url": cdn_url,
                    "href": href
                })
        return page_num, items
    except Exception as e:
        print(f"[Aviso] Erro na página {page_num}: {e}")
        return page_num, []


def download_single_image(item, product_id):
    code = item["code"]
    cdn_url = item["cdn_url"]
    filename = f"{product_id}_{code}.webp"
    file_path = os.path.join(STORAGE_DIR, filename)
    
    # Se já existir e tiver tamanho válido, reutiliza
    if os.path.exists(file_path) and os.path.getsize(file_path) > 1000:
        with open(file_path, "rb") as f:
            content = f.read()
        sha256 = hashlib.sha256(content).hexdigest()
        return {
            "product_id": product_id,
            "filename": filename,
            "local_path": f"/storage/products/{filename}",
            "file_size": len(content),
            "sha256": sha256,
            "cdn_url": cdn_url,
            "success": True
        }

    try:
        resp = requests.get(cdn_url, headers=HEADERS, timeout=12)
        if resp.status_code == 200 and len(resp.content) > 500:
            content = resp.content
            sha256 = hashlib.sha256(content).hexdigest()
            with open(file_path, "wb") as f:
                f.write(content)
            return {
                "product_id": product_id,
                "filename": filename,
                "local_path": f"/storage/products/{filename}",
                "file_size": len(content),
                "sha256": sha256,
                "cdn_url": cdn_url,
                "success": True
            }
        else:
            return {"product_id": product_id, "success": False, "error": f"HTTP {resp.status_code}"}
    except Exception as e:
        return {"product_id": product_id, "success": False, "error": str(e)}


def main():
    print("=== [1/4] Lendo produtos do banco de dados local ===")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT id, product_code FROM products WHERE product_code IS NOT NULL")
    db_products = {str(row[1]).strip(): row[0] for row in cursor.fetchall()}
    print(f"Total de produtos mapeados no banco: {len(db_products)}")

    print("\n=== [2/4] Raspando páginas da fonte com assinaturas válidas (1 a 77) ===")
    code_to_item = {}
    with ThreadPoolExecutor(max_workers=8) as executor:
        futures = [executor.submit(fetch_page_items, p) for p in range(1, 78)]
        done_pages = 0
        for f in as_completed(futures):
            p_num, items = f.result()
            done_pages += 1
            for it in items:
                c = str(it["code"]).strip()
                if c not in code_to_item:
                    code_to_item[c] = it
            if done_pages % 10 == 0 or done_pages == 77:
                print(f"Páginas processadas: {done_pages}/77 | Imagens encontradas: {len(code_to_item)}")

    print(f"\nTotal de produtos com imagem encontrada na fonte: {len(code_to_item)}")

    # Parear com produtos do banco
    download_tasks = []
    for code, item in code_to_item.items():
        if code in db_products:
            product_id = db_products[code]
            download_tasks.append((item, product_id))

    print(f"Produtos do banco correspondentes para download: {len(download_tasks)}")

    print("\n=== [3/4] Baixando imagens em paralelo para storage/products/ ===")
    results = []
    success_count = 0
    fail_count = 0
    with ThreadPoolExecutor(max_workers=12) as executor:
        futures = [executor.submit(download_single_image, item, pid) for item, pid in download_tasks]
        for f in as_completed(futures):
            res = f.result()
            results.append(res)
            if res.get("success"):
                success_count += 1
            else:
                fail_count += 1
            total_done = success_count + fail_count
            if total_done % 100 == 0 or total_done == len(download_tasks):
                print(f"Progresso download: {total_done}/{len(download_tasks)} (Sucesso: {success_count}, Falhas: {fail_count})")

    print(f"\nDownload concluído! Sucessos: {success_count}, Falhas: {fail_count}")

    print("\n=== [4/4] Atualizando registros no banco de dados SQLite ===")
    updated_images = 0
    for r in results:
        if r.get("success"):
            pid = r["product_id"]
            local_path = r["local_path"]
            filename = r["filename"]
            file_size = r["file_size"]
            sha256 = r["sha256"]
            cdn_url = r["cdn_url"]
            
            # Verifica se já existe ProductImage para esse product_id
            cursor.execute("SELECT id FROM product_images WHERE product_id = ?", (pid,))
            rows = cursor.fetchall()
            if rows:
                cursor.execute("""
                    UPDATE product_images 
                    SET local_path = ?, filename = ?, file_size = ?, sha256 = ?, download_status = 'downloaded', image_url_original = ?, updated_at = datetime('now')
                    WHERE product_id = ?
                """, (local_path, filename, file_size, sha256, cdn_url, pid))
            else:
                cursor.execute("""
                    INSERT INTO product_images (product_id, image_url_original, local_path, filename, file_size, sha256, is_main, download_status, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, 1, 'downloaded', datetime('now'), datetime('now'))
                """, (pid, cdn_url, local_path, filename, file_size, sha256))
            
            cursor.execute("UPDATE products SET main_image_id = (SELECT id FROM product_images WHERE product_id = ? LIMIT 1) WHERE id = ?", (pid, pid))
            updated_images += 1

    conn.commit()
    conn.close()
    print(f"Banco de dados atualizado com {updated_images} imagens locais!")

    # Sincronizar com AppData do usuário se existir
    appdata = os.environ.get("APPDATA")
    if appdata:
        appdata_storage = os.path.join(appdata, "catalogador-inteligente", "CatalogadorData", "storage", "products")
        if os.path.exists(os.path.dirname(appdata_storage)):
            os.makedirs(appdata_storage, exist_ok=True)
            import shutil
            copied = 0
            for fn in os.listdir(STORAGE_DIR):
                src = os.path.join(STORAGE_DIR, fn)
                dst = os.path.join(appdata_storage, fn)
                if not os.path.exists(dst) or os.path.getsize(dst) != os.path.getsize(src):
                    shutil.copy2(src, dst)
                    copied += 1
            print(f"Sincronizados {copied} arquivos com o AppData local para teste imediato.")
            
            # Também copia o banco atualizado para o AppData
            appdata_db = os.path.join(appdata, "catalogador-inteligente", "CatalogadorData", "catalogador.db")
            if os.path.exists(os.path.dirname(appdata_db)):
                shutil.copy2(DB_PATH, appdata_db)
                print("Banco de dados catalogador.db sincronizado com o AppData local.")


if __name__ == "__main__":
    main()
