from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from app.db.session import get_db
from app.db.models import Product

router = APIRouter(prefix="/products", tags=["products"])

# Pydantic Şemaları (İstek ve Yanıt verilerini doğrulamak için)
class ProductBase(BaseModel):
    title: str
    category: str | None = None
    price: float

class ProductCreate(ProductBase):
    pass

class ProductResponse(ProductBase):
    id: int
    ai_demand_score: float

    class Config:
        from_attributes = True

# --- API Endpoints (Yolları) ---

# 1. Yeni Ürün Ekleme Rotaları
@router.post("/", response_model=ProductResponse)
def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    db_product = Product(
        title=product.title,
        category=product.category,
        price=product.price,
        ai_demand_score=0.85  # Şimdilik mock/örnek bir yapay zekâ tahmin skoru veriyoruz
    )
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

# 2. Tüm Ürünleri Listeleme Rotası
@router.get("/", response_model=List[ProductResponse])
def get_all_products(db: Session = Depends(get_db)):
    return db.query(Product).all()