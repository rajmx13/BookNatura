import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

_data_dir = os.getenv("CATALOGADOR_DATA_DIR")
if _data_dir:
    os.makedirs(_data_dir, exist_ok=True)
    _default_db_url = f"sqlite:///{os.path.abspath(os.path.join(_data_dir, 'catalogador.db'))}"
else:
    _default_db_url = "sqlite:///./catalogador.db"

DATABASE_URL = os.getenv("DATABASE_URL", _default_db_url)

# SQLite settings
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    echo=False,
    future=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
