from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.db.session import engine
from app.db.models import Base
from app.api.products import router as products_router
from app.ai.churn_service import MODEL_VERSION, ChurnPredictionService, ModelNotLoadedError
from app.ai.schemas import ChurnBatchInput, ChurnInput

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

# Ürün rotalarını ana uygulamaya dahil ediyoruz
app.include_router(products_router)

@app.get("/")
def home():
    return {"status": "BazaarAI Backend tıkır tıkır çalışıyor!"}

# 🤖 Yapay Zekâ Terk Risk (Churn) Analiz API Noktası
@app.post("/api/ai/predict-churn")
def analyze_customer_churn(data: ChurnInput):
    # 1. KVKK Anonimleştirme Motoru (kimlik bilgileri modele hiç gitmez)
    safe_data = ai_service.anonymize_data(data.model_dump(include={"customer_id", "name", "email"}))

    # 2. Eğitilmiş XGBoost modeliyle terk olasılığı
    features = data.model_features()
    try:
        risk_score = ai_service.predict_risk(features)
        risk_factors = ai_service.explain_risk(features)
    except ModelNotLoadedError as e:
        raise HTTPException(status_code=503, detail=str(e))

    # 3. Kişiselleştirilmiş Aksiyon Stratejisi
    return {
        "customer_id": safe_data["customer_id"],
        "kvkk_compliant_identity": safe_data["name"],
        "churn_risk_probability": round(risk_score * 100, 2),  # Yüzdelik skor
        "model_version": MODEL_VERSION,
        "risk_factors": risk_factors,  # SHAP: skoru en çok etkileyen faktörler
        "ai_insights": ai_service.generate_strategy(risk_score),
    }


# 📋 Toplu Churn Analizi: yüklenen müşteri listesini tek istekte skorlar
@app.post("/api/ai/predict-churn/batch")
def analyze_customer_churn_batch(data: ChurnBatchInput):
    try:
        scores = ai_service.predict_risks([c.model_features() for c in data.customers])
    except ModelNotLoadedError as e:
        raise HTTPException(status_code=503, detail=str(e))

    counts = {"high": 0, "medium": 0, "low": 0}
    results = []
    for customer, score in zip(data.customers, scores):
        level = ai_service.risk_level(score)
        counts[level] += 1
        safe_data = ai_service.anonymize_data(customer.model_dump(include={"customer_id", "name"}))
        results.append({
            "customer_id": safe_data["customer_id"],
            "kvkk_compliant_identity": safe_data["name"],
            "churn_risk_probability": round(score * 100, 2),
            "risk_level": level,
        })

    return {
        "model_version": MODEL_VERSION,
        "summary": {
            "total_customers": len(results),
            "average_risk": round(sum(scores) / len(scores) * 100, 2),
            "risk_counts": counts,
        },
        "results": results,  # İstekteki sırayla aynı
    }
