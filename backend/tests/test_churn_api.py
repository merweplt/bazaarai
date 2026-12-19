import os

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")

from fastapi.testclient import TestClient

from app.ai.churn_service import ChurnPredictionService
from app.main import app

client = TestClient(app)

NEW_FIBER_CUSTOMER = {
    "customer_id": "C-001",
    "name": "Ayşe Yılmaz",
    "email": "ayse@example.com",
    "tenure": 2,
    "monthly_charges": 80.0,
    "total_charges": 160.0,
    "contract": "Month-to-month",
    "paperless_billing": "Yes",
    "payment_method": "Electronic check",
    "gender": "Female",
    "senior_citizen": "No",
    "partner": "No",
    "dependents": "No",
    "phone_service": "Yes",
    "multiple_lines": "No",
    "internet_service": "Fiber optic",
    "online_security": "No",
    "online_backup": "No",
    "device_protection": "No",
    "tech_support": "No",
    "streaming_tv": "No",
    "streaming_movies": "No",
}

LOYAL_CUSTOMER = {
    **NEW_FIBER_CUSTOMER,
    "customer_id": "C-002",
    "tenure": 60,
    "monthly_charges": 25.0,
    "total_charges": 1500.0,
    "contract": "Two year",
    "payment_method": "Credit card (automatic)",
    "paperless_billing": "No",
    "partner": "Yes",
    "internet_service": "No",
    **{k: "No internet service" for k in (
        "online_security", "online_backup", "device_protection",
        "tech_support", "streaming_tv", "streaming_movies",
    )},
}


def test_high_risk_customer_gets_high_risk_strategy():
    r = client.post("/api/ai/predict-churn", json=NEW_FIBER_CUSTOMER)
    assert r.status_code == 200
    body = r.json()
    assert body["churn_risk_probability"] >= 70
    assert body["ai_insights"]["status"] == "Yüksek Risk"
    assert body["model_version"] == "xgboost-telco-v1"


def test_loyal_customer_is_low_risk():
    body = client.post("/api/ai/predict-churn", json=LOYAL_CUSTOMER).json()
    assert body["churn_risk_probability"] < 40
    assert body["ai_insights"]["status"] == "Güvenli Alan"


def test_identity_is_masked_in_response():
    body = client.post("/api/ai/predict-churn", json=NEW_FIBER_CUSTOMER).json()
    assert "Yılmaz" not in body["kvkk_compliant_identity"]
    assert "email" not in body


def test_unknown_category_is_rejected():
    bad = {**NEW_FIBER_CUSTOMER, "contract": "Weekly"}
    assert client.post("/api/ai/predict-churn", json=bad).status_code == 422


def test_missing_model_returns_503(monkeypatch, tmp_path):
    import app.main as main

    monkeypatch.setattr(main, "ai_service", ChurnPredictionService(tmp_path / "missing.joblib"))
    r = client.post("/api/ai/predict-churn", json=NEW_FIBER_CUSTOMER)
    assert r.status_code == 503
