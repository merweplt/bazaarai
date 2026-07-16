from sqlalchemy import Column, Integer, String, Float, DateTime
from sqlalchemy.orm import declarative_base
from datetime import datetime

# SQLAlchemy modellerinin türeyeceği ana sınıfı tanımlıyoruz
Base = declarative_base()

class Product(Base):
    __tablename__ = "products"  # Veritabanındaki tablo adı

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)        # Ürün Başlığı
    category = Column(String, index=True, nullable=True)     # Kategori
    price = Column(Float, nullable=False)                    # Fiyatı
    ai_demand_score = Column(Float, default=0.0)             # Yapay Zeka Talep Tahmin Skoru (0.0 - 1.0)
    created_at = Column(DateTime, default=datetime.utcnow)   # Eklenme Tarihi