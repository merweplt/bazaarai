from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# Buluttaki Supabase veritabanı motorunu çalıştırıyoruz
engine = create_engine(settings.DATABASE_URL)

# Veritabanı işlemleri için oturum fabrikası kurguluyoruz
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# API isteklerinde veritabanı bağlantısını açıp kapatacak olan ana fonksiyon
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()