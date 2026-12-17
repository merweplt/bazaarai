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

Interactive docs are available at `http://localhost:8000/docs` once the backend is running.

Example request:

```bash
curl -X POST http://localhost:8000/api/ai/predict-churn \
  -H "Content-Type: application/json" \
  -d '{"customer_id":"c1","name":"Ayse Yilmaz","email":"ayse@example.com","monthly_login":2,"support_tickets":5,"total_spend":100}'
```

```json
{
  "customer_id": "c1",
  "kvkk_compliant_identity": "A*** Özellik Maskelendi",
  "churn_risk_probability": 90.0,
  "ai_insights": { "status": "Yüksek Risk", "action": "Kritik Kayıp Riski! ..." }
}
```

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

Set `DATABASE_URL` in `backend/.env` to your PostgreSQL connection string, or use `sqlite:///./bazaarai.db` for a quick local run. Tables are created automatically on startup.

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

## 📁 Project Structure

```
bazaarai/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, churn endpoint
│   │   ├── api/products.py      # Product routes
│   │   ├── ai/churn_service.py  # Risk scoring, anonymization, strategy rules
│   │   ├── ai/models/           # Trained churn model (joblib)
│   │   ├── db/                  # SQLAlchemy models and session
│   │   └── core/config.py       # Environment settings
│   └── ml/
│       ├── train_churn.py       # Training and evaluation script
│       ├── metrics.json         # Model results
│       └── README.md            # Model report
└── frontend/
    └── src/App.jsx              # B2B panel and B2C app screens
```

## 📌 Project Status and Roadmap

This is a working prototype. To be transparent about what is real today:

- The **backend API and database layer** are fully working.
- An **XGBoost churn model** is trained and evaluated on the public IBM Telco Customer Churn dataset (ROC-AUC 0.848, recall 0.805 on a held-out test set). See the [model report](backend/ml/README.md).
- The **churn endpoint** still uses a rule-based baseline; serving the trained model is the next step.
- The **frontend** runs on sample data and is not yet connected to the backend.

Next steps:

- [x] Train a gradient boosting churn model (XGBoost) on a public churn dataset
- [ ] Serve the trained model from the churn endpoint
- [ ] Explain individual predictions with SHAP values in the dashboard
- [ ] Connect the frontend to the API (products, churn scoring)
- [ ] Add authentication and tests
