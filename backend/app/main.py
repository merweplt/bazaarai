from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app.db.session import engine
from app.db.models import Base
from app.api.products import router as products_router
from app.ai.churn_service import ChurnPredictionService

# Uygulama ayağa kalkarken tabloları otomatik oluşturur (Supabase açılınca çalışacak)
try:
    Base.metadata.create_all(bind=engine)
except Exception:
    print("Veritabanına bağlanılamadı, Supabase'in gelmesi bekleniyor...")

app = FastAPI(title="BazaarAI API", version="1.0")

# 🌐 Arkadaşının (Frontend) seninle sorunsuz konuşabilmesi için CORS köprüsü
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Geliştirme aşamasında ön yüzün erişimine izin verir
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Yapay zekâ servisimizi başlatalım
ai_service = ChurnPredictionService()

# 📊 B2B Panelinden Gelecek Müşteri Veri Şeması
class ChurnInput(BaseModel):
    customer_id: str
    name: str
    email: str
    monthly_login: int
    support_tickets: int
    total_spend: float

# Ürün rotalarını ana uygulamaya dahil ediyoruz
app.include_router(products_router)

@app.get("/")
def home():
    return {"status": "BazaarAI Backend tıkır tıkır çalışıyor!"}

# 🤖 Yapay Zekâ Terk Risk (Churn) Analiz API Noktası
@app.post("/api/ai/predict-churn")
async def analyze_customer_churn(data: ChurnInput):
    try:
        # 1. KVKK Anonimleştirme Motoru
        safe_data = ai_service.anonymize_data(data.dict())
        
        # 2. XGBoost Matrisi için Özellikleri Hazırla
        features = [data.monthly_login, data.support_tickets, data.total_spend]
        
        # 3. Model Skoru ve Kişiselleştirilmiş Aksiyon Stratejisi
        risk_score = ai_service.predict_risk(features)
        strategy = ai_service.generate_strategy(risk_score)
        
        return {
            "customer_id": safe_data["customer_id"],
            "kvkk_compliant_identity": safe_data["name"],
            "churn_risk_probability": round(risk_score * 100, 2),  # Yüzdelik skor
            "ai_insights": strategy
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))