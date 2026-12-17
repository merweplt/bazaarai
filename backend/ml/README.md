# Churn Model

A gradient boosting model that predicts whether a customer will leave (churn), trained on the public **IBM Telco Customer Churn** dataset.

## Dataset

- 7,043 customers, 19 features (contract, services, billing, tenure, charges), binary `Churn` label
- Class balance: **26.5% churn**, so the classes are imbalanced
- Cleaning: `TotalCharges` is blank for 11 customers, all with `tenure = 0` (not billed yet); these are set to 0. `customerID` is dropped.
- Source: [IBM/telco-customer-churn-on-icp4d](https://github.com/IBM/telco-customer-churn-on-icp4d) (Apache License 2.0). The CSV is not committed; see [Reproduce](#reproduce).

What the raw data already shows:

| Segment | Churn rate |
|---|---|
| Month-to-month contract | 42.7% |
| Two-year contract | 2.8% |
| Fiber optic internet | 41.9% |
| Electronic check payment | 45.3% |
| First 6 months (tenure ≤ 6) | 52.9% |
| Tenure over 4 years | 9.5% |

## Method

- Stratified 80/20 train/test split (`random_state=42`); the test set is used only once, for the final numbers below.
- One-hot encoding for categorical features inside a scikit-learn `Pipeline`, so the same preprocessing runs at prediction time.
- **Baseline:** Logistic Regression with balanced class weights.
- **XGBoost:** `scale_pos_weight` for class imbalance, tuned with a 30-iteration randomized search and 5-fold stratified cross-validation on the training set (ROC-AUC).

## Results (test set, 1,409 customers)

| Model | ROC-AUC | PR-AUC | Precision | Recall | F1 |
|---|---|---|---|---|---|
| Logistic Regression | 0.842 | 0.632 | 0.504 | 0.783 | 0.614 |
| **XGBoost** | **0.848** | **0.662** | **0.519** | **0.805** | **0.631** |

XGBoost cross-validated ROC-AUC on the training set: 0.848, consistent with the test score.

At a 0.5 threshold, XGBoost finds **301 of 374 churners (80.5%)**, with 279 false alarms among 1,035 loyal customers. For a retention campaign, a missed churner usually costs more than an unnecessary discount, so recall is favored over precision here. The threshold can be raised if campaigns are expensive.

**Honest reading:** XGBoost beats the linear baseline, but only by a small margin. Most of the signal in this dataset is captured by a few strong features (contract type, internet service, tenure), which a linear model also handles well.

### Most important features (XGBoost gain)

1. Contract: Month-to-month
2. Online Backup: No internet service
3. Contract: Two year
4. Online Security: No
5. Internet Service: Fiber optic
6. Tech Support: No

## Reproduce

```bash
cd backend
pip install -r requirements.txt
curl -L -o data/telco_customer_churn.csv https://raw.githubusercontent.com/IBM/telco-customer-churn-on-icp4d/master/data/Telco-Customer-Churn.csv
python ml/train_churn.py
```

The script writes the trained pipeline to `app/ai/models/churn_xgb.joblib` and all metrics to [`ml/metrics.json`](metrics.json).

## Next steps

- [ ] Serve this model from the `/api/ai/predict-churn` endpoint (the endpoint still uses the rule-based baseline)
- [ ] Per-customer explanations with SHAP
- [ ] Threshold tuning based on campaign cost
