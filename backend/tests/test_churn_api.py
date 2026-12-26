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


def test_risk_factors_explain_the_score():
    body = client.post("/api/ai/predict-churn", json=NEW_FIBER_CUSTOMER).json()
    factors = body["risk_factors"]
    assert 1 <= len(factors) <= 5
    # Sorted by size of impact, and every factor names a request field with its value.
    impacts = [abs(f["impact"]) for f in factors]
    assert impacts == sorted(impacts, reverse=True)
    for f in factors:
        assert NEW_FIBER_CUSTOMER[f["feature"]] == f["value"]
    # Month-to-month contract is the model's strongest churn signal.
    contract = next(f for f in factors if f["feature"] == "contract")
    assert contract["effect"] == "increases_risk"


def test_shap_values_add_up_to_the_prediction():
    import math

    import app.main as main

    features = main.ChurnInput(**NEW_FIBER_CUSTOMER).model_features()
    probability = main.ai_service.predict_risk(features)
    all_factors = main.ai_service.explain_risk(features, top_n=len(features))
    bias = math.log(probability / (1 - probability)) - sum(f["impact"] for f in all_factors)
    # SHAP contributions plus the model's base value reconstruct the log-odds.
    loyal = main.ChurnInput(**LOYAL_CUSTOMER).model_features()
    loyal_p = main.ai_service.predict_risk(loyal)
    loyal_sum = sum(f["impact"] for f in main.ai_service.explain_risk(loyal, top_n=len(loyal)))
    assert math.isclose(math.log(loyal_p / (1 - loyal_p)) - loyal_sum, bias, abs_tol=0.02)


def test_batch_matches_single_predictions():
    customers = [LOYAL_CUSTOMER, NEW_FIBER_CUSTOMER]
    r = client.post("/api/ai/predict-churn/batch", json={"customers": customers})
    assert r.status_code == 200
    body = r.json()
    assert [c["customer_id"] for c in body["results"]] == ["C-002", "C-001"]
    for customer, result in zip(customers, body["results"]):
        single = client.post("/api/ai/predict-churn", json=customer).json()
        assert result["churn_risk_probability"] == single["churn_risk_probability"]
    assert body["summary"]["total_customers"] == 2
    assert body["summary"]["risk_counts"] == {"high": 1, "medium": 0, "low": 1}


def test_batch_masks_identity():
    r = client.post("/api/ai/predict-churn/batch", json={"customers": [NEW_FIBER_CUSTOMER]})
    assert "Yılmaz" not in r.text
    assert "ayse@example.com" not in r.text


def test_batch_error_points_to_the_bad_row():
    bad = {**NEW_FIBER_CUSTOMER, "contract": "Weekly"}
    r = client.post("/api/ai/predict-churn/batch", json={"customers": [LOYAL_CUSTOMER, bad]})
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"] == ["body", "customers", 1, "contract"]


def test_batch_size_limits():
    for customers in ([], [LOYAL_CUSTOMER] * 1001):
        r = client.post("/api/ai/predict-churn/batch", json={"customers": customers})
        assert r.status_code == 422


def test_batch_missing_model_returns_503(monkeypatch, tmp_path):
    import app.main as main

    monkeypatch.setattr(main, "ai_service", ChurnPredictionService(tmp_path / "missing.joblib"))
    r = client.post("/api/ai/predict-churn/batch", json={"customers": [LOYAL_CUSTOMER]})
    assert r.status_code == 503


def test_empty_name_is_rejected():
    r = client.post("/api/ai/predict-churn", json={**NEW_FIBER_CUSTOMER, "name": ""})
    assert r.status_code == 422
