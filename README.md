# BazaarAI 🛒

**A B2B2C marketplace prototype that connects small businesses with local customers.**

Businesses upload customer data, see which customers are at risk of leaving (churn), and turn those insights into targeted local campaigns. Customers discover nearby shops, follow their interests and collect coupons.

## ✨ Features

**For businesses (B2B panel)**
- Customer data upload with a KVKK (Turkish data protection law) consent step
- Churn dashboard: monthly churn trend, risk factor breakdown, campaign triggers
- Churn risk API that scores a customer and suggests a retention action
- KVKK-style anonymization: names and e-mails are masked in API responses
- Premium plan and checkout flow (UI demo, no real payments)

**For customers (B2C app)**
- Nearby shop discovery with category filters and interests
- Coupon wallet and favorites
- Assistant chat panel (UI demo)

## 🛠 Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Framer Motion, Recharts |
| Backend | Python, FastAPI, Pydantic, SQLAlchemy |
| Machine Learning | scikit-learn, XGBoost, pandas |
| Database | PostgreSQL (Supabase); SQLite works for local development |

```
React (Vite)  ──REST──▶  FastAPI  ──SQLAlchemy──▶  PostgreSQL
```

## 🔌 API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `GET` | `/products/` | List products |
| `POST` | `/products/` | Create a product |
| `POST` | `/api/ai/predict-churn` | Score a customer's churn risk and return a retention strategy |
| `POST` | `/api/ai/predict-churn/batch` | Score up to 1,000 customers in one request and return a risk summary |

Interactive docs are available at `http://localhost:8000/docs` once the backend is running.

Example request:

```bash
curl -X POST http://localhost:8000/api/ai/predict-churn \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": "c1", "name": "Ayse Yilmaz", "email": "ayse@example.com",
    "tenure": 2, "monthly_charges": 80.0, "total_charges": 160.0,
    "contract": "Month-to-month", "paperless_billing": "Yes", "payment_method": "Electronic check",
    "gender": "Female", "senior_citizen": "No", "partner": "No", "dependents": "No",
    "phone_service": "Yes", "multiple_lines": "No", "internet_service": "Fiber optic",
    "online_security": "No", "online_backup": "No", "device_protection": "No",
    "tech_support": "No", "streaming_tv": "No", "streaming_movies": "No"
  }'
```

The fields match the features the model was trained on; allowed values are listed in [`app/ai/schemas.py`](backend/app/ai/schemas.py). `risk_factors` lists the five features that moved this customer's score the most (SHAP values from XGBoost's built-in TreeSHAP, in log-odds; positive raises the risk). Unknown values are rejected with `422`, and the endpoint returns `503` if the model file is missing.

```json
{
  "customer_id": "c1",
  "kvkk_compliant_identity": "A*** Özellik Maskelendi",
  "churn_risk_probability": 86.44,
  "model_version": "xgboost-telco-v1",
  "risk_factors": [
    { "feature": "contract", "value": "Month-to-month", "impact": 0.599, "effect": "increases_risk" },
    { "feature": "tenure", "value": 2, "impact": 0.379, "effect": "increases_risk" },
    { "feature": "internet_service", "value": "Fiber optic", "impact": 0.222, "effect": "increases_risk" }
  ],
  "ai_insights": { "status": "Yüksek Risk", "action": "Kritik Kayıp Riski! ..." }
}
```

The batch endpoint takes `{"customers": [...]}` with the same customer fields. It returns a masked score and `risk_level` (`high`, `medium`, `low`) per customer in request order, plus a `summary` with the average risk and the count per level. If any customer is invalid, the whole request is rejected with `422` and the error names the row and field.

## 🚀 Getting Started

**Backend**

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env         # macOS/Linux: cp .env.example .env
uvicorn app.main:app --reload
```

Run the API tests (from `backend/`):

```bash
pip install -r requirements-dev.txt
pytest
```

Set `DATABASE_URL` in `backend/.env` to your PostgreSQL connection string, or use `sqlite:///./bazaarai.db` for a quick local run. Tables are created automatically on startup.

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

The risk panel calls the API at `http://localhost:8000`; set `VITE_API_URL` to use another address.

## 📁 Project Structure

```
bazaarai/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, churn endpoint
│   │   ├── api/products.py      # Product routes
│   │   ├── ai/churn_service.py  # Model loading, scoring, anonymization, strategy rules
│   │   ├── ai/schemas.py        # Churn request schema
│   │   ├── ai/models/           # Trained churn model (joblib)
│   │   ├── db/                  # SQLAlchemy models and session
│   │   └── core/config.py       # Environment settings
│   ├── ml/
│   │   ├── train_churn.py       # Training and evaluation script
│   │   ├── metrics.json         # Model results
│   │   └── README.md            # Model report
│   └── tests/                   # API tests (pytest)
└── frontend/
    └── src/
        ├── App.jsx              # B2B panel and B2C app screens
        ├── RiskExplainer.jsx    # Live churn score and risk factors
        └── sampleCustomers.js   # Fictional customers for the demo
```

## 📌 Project Status and Roadmap

This is a working prototype. To be transparent about what is real today:

- The **backend API and database layer** are fully working.
- An **XGBoost churn model** is trained and evaluated on the public IBM Telco Customer Churn dataset (ROC-AUC 0.848, recall 0.805 on a held-out test set). See the [model report](backend/ml/README.md).
- The **churn endpoint** serves the trained XGBoost model and explains each score with SHAP values, with request validation and API tests.
- The **frontend** shows live model predictions and risk factors for sample customers. The rest of the dashboard (totals, charts, CSV upload, campaigns) and the B2C app still run on sample data.

Next steps:

- [x] Train a gradient boosting churn model (XGBoost) on a public churn dataset
- [x] Serve the trained model from the churn endpoint
- [x] Explain individual predictions with SHAP values in the API
- [x] Show the risk factors in the dashboard for sample customers
- [x] Score a list of customers in one request (batch endpoint)
- [ ] Connect the rest of the frontend to the API (products, scoring uploaded customers)
- [ ] Add authentication and broaden test coverage
