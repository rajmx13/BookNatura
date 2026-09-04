import sys
import os

# Ensure root directory is on PYTHONPATH
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from database.connection import engine, Base, SessionLocal
from database.models import ProductType, Source, Brand, Line, ClassificationRule


def init_database():
    print("Creating all tables in SQLite database...")
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully.")

    db = SessionLocal()
    try:
        # Seed Product Types
        default_types = [
            ("produto", "Produto Regular"),
            ("kit", "Kit de Produtos"),
            ("combo", "Combo Promocional"),
            ("presente", "Presente / Estojo"),
            ("refil", "Refil Econômico"),
            ("promocao", "Item Promocional"),
            ("lancamento", "Lançamento de Ciclo"),
            ("acessorio", "Acessório"),
            ("outro", "Outro")
        ]
        for slug, desc in default_types:
            name = slug.capitalize()
            exists = db.query(ProductType).filter_by(slug=slug).first()
            if not exists:
                db.add(ProductType(name=name, slug=slug, description=desc))

        # Seed Source
        source = db.query(Source).filter_by(name="BR Catálogos — Natura").first()
        if not source:
            source = Source(
                name="BR Catálogos — Natura",
                base_url="https://brcatalogos.com.br",
                products_url="https://brcatalogos.com.br/revista-natura/produtos",
                source_type="web",
                active=True,
                configuration={"default_brand": "Natura"}
            )
            db.add(source)
            db.flush()

        # Seed Brand
        brand = db.query(Brand).filter_by(name="Natura").first()
        if not brand:
            brand = Brand(name="Natura", normalized_name="natura")
            db.add(brand)
            db.flush()

        # Seed Known Lines
        known_lines = [
            "Mamãe e Bebê", "Chronos", "Tododia", "Ekos", "Essencial",
            "Kaiak", "Una", "Faces", "Humor", "Homem", "Biografia",
            "Luna", "Ilía", "Sr N", "Fotoequilíbrio", "Plant", "Lumina",
            "Águas", "Kriska", "Naturé", "Sève", "Erva Doce", "Aquarela"
        ]
        for line_name in known_lines:
            exists = db.query(Line).filter_by(brand_id=brand.id, name=line_name).first()
            if not exists:
                db.add(Line(
                    brand_id=brand.id,
                    name=line_name,
                    normalized_name=line_name.lower().strip()
                ))

        # Seed Initial Classification Rules
        rules = [
            ("Detect Refil", "name", "contains", "refil", "product_type", "refil", 10),
            ("Detect Kit", "name", "contains", "kit", "product_type", "kit", 20),
            ("Detect Combo", "name", "contains", "combo", "product_type", "combo", 20),
            ("Detect Presente", "name", "contains", "presente", "product_type", "presente", 30),
            ("Detect Estojo", "name", "contains", "estojo", "product_type", "presente", 30),
        ]
        for name, field, op, val, rtype, rval, priority in rules:
            exists = db.query(ClassificationRule).filter_by(name=name).first()
            if not exists:
                db.add(ClassificationRule(
                    name=name, field=field, operator=op, value=val,
                    result_type=rtype, result_value=rval, priority=priority, active=True
                ))

        db.commit()
        print("Database seeded with initial types, source, brand, lines, and classification rules.")
    finally:
        db.close()


if __name__ == "__main__":
    init_database()
