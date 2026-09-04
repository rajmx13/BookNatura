import io
import json
import pandas as pd
from typing import Optional
from fastapi import APIRouter, Depends, Query, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database.connection import get_db
from database.models import Product, CatalogProduct, Brand, Line, Category
from scripts.backup_db import backup_database

router = APIRouter(prefix="/api", tags=["export"])


def query_products_for_export(
    db: Session,
    category: Optional[str] = None,
    line: Optional[str] = None,
    promotion: Optional[bool] = None,
    kit: Optional[bool] = None
):
    query = db.query(Product)
    if category:
        query = query.join(Category, Product.category_id == Category.id).filter(Category.slug == category)
    if line:
        query = query.join(Line, Product.line_id == Line.id).filter(Line.name.ilike(f"%{line}%"))
    if promotion is not None:
        query = query.filter(Product.is_promotion == promotion)
    if kit is not None:
        query = query.filter(Product.is_kit == kit)

    products = query.all()
    rows = []
    for p in products:
        latest_cp = p.catalog_products[-1] if p.catalog_products else None
        main_img = next((img for img in p.images if img.is_main), p.images[0] if p.images else None)

        rows.append({
            "ID": p.id,
            "Código": p.product_code,
            "Nome Original": p.name_original,
            "Nome Normalizado": p.name_normalized,
            "Marca": p.brand.name if p.brand else "Natura",
            "Linha": p.line.name if p.line else "",
            "Categoria": p.category.name if p.category else "",
            "Tipo": p.product_type.name if p.product_type else "Produto",
            "Volume": p.volume or "",
            "Preço Regular (R$)": latest_cp.price if latest_cp else None,
            "Preço Promocional (R$)": latest_cp.promotional_price if latest_cp else None,
            "Desconto (%)": latest_cp.discount_percentage if latest_cp else None,
            "Ciclo": latest_cp.catalog.cycle if (latest_cp and latest_cp.catalog) else "",
            "Página Catálogo": latest_cp.catalog_page if latest_cp else "",
            "É Kit": "Sim" if p.is_kit else "Não",
            "É Combo": "Sim" if p.is_combo else "Não",
            "É Presente": "Sim" if p.is_gift else "Não",
            "É Refil": "Sim" if p.is_refill else "Não",
            "É Promoção": "Sim" if p.is_promotion else "Não",
            "Qualidade dos Dados": p.data_quality_score,
            "Imagem URL": main_img.image_url_original if main_img else "",
            "URL Fonte": p.source_url or ""
        })
    return rows


EXPORT_COLUMNS = [
    "ID", "Código", "Nome Original", "Nome Normalizado", "Marca", "Linha",
    "Categoria", "Tipo", "Volume", "Preço Regular (R$)", "Preço Promocional (R$)",
    "Desconto (%)", "Ciclo", "Página Catálogo", "É Kit", "É Combo",
    "É Presente", "É Refil", "É Promoção", "Qualidade dos Dados", "Imagem URL", "URL Fonte"
]


@router.get("/export/products.csv")
def export_csv(
    category: Optional[str] = None,
    line: Optional[str] = None,
    promotion: Optional[bool] = None,
    kit: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    rows = query_products_for_export(db, category, line, promotion, kit)
    df = pd.DataFrame(rows, columns=EXPORT_COLUMNS)
    stream = io.StringIO()
    df.to_csv(stream, index=False, sep=";", encoding="utf-8-sig")

    response = Response(content=stream.getvalue(), media_type="text/csv; charset=utf-8-sig")
    response.headers["Content-Disposition"] = "attachment; filename=produtos_natura.csv"
    return response


@router.get("/export/products.xlsx")
def export_excel(
    category: Optional[str] = None,
    line: Optional[str] = None,
    promotion: Optional[bool] = None,
    kit: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    rows = query_products_for_export(db, category, line, promotion, kit)
    df = pd.DataFrame(rows, columns=EXPORT_COLUMNS)

    output = io.BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        df.to_excel(writer, sheet_name="Produtos Natura", index=False)
    output.seek(0)

    headers = {"Content-Disposition": "attachment; filename=produtos_natura.xlsx"}
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers
    )


@router.get("/export/products.json")
def export_json(
    category: Optional[str] = None,
    line: Optional[str] = None,
    promotion: Optional[bool] = None,
    kit: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    rows = query_products_for_export(db, category, line, promotion, kit)
    return Response(
        content=json.dumps(rows, ensure_ascii=False, indent=2),
        media_type="application/json; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=produtos_natura.json"}
    )


@router.post("/database/backup")
def create_backup():
    try:
        backup_path = backup_database()
        return {"message": "Backup criado com sucesso", "backup_path": backup_path}
    except Exception as e:
        return {"error": str(e)}
