"""Train and evaluate the BazaarAI churn model on the IBM Telco Customer Churn dataset.

Usage (from the backend/ folder):
    python ml/train_churn.py

Outputs:
    app/ai/models/churn_xgb.joblib   trained preprocessing + XGBoost pipeline
    ml/metrics.json                  evaluation results for every model
"""
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import RandomizedSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "telco_customer_churn.csv"
MODEL_PATH = ROOT / "app" / "ai" / "models" / "churn_xgb.joblib"
METRICS_PATH = ROOT / "ml" / "metrics.json"
SEED = 42

NUMERIC = ["tenure", "MonthlyCharges", "TotalCharges"]
CATEGORICAL = [
    "gender", "SeniorCitizen", "Partner", "Dependents", "PhoneService", "MultipleLines",
    "InternetService", "OnlineSecurity", "OnlineBackup", "DeviceProtection", "TechSupport",
    "StreamingTV", "StreamingMovies", "Contract", "PaperlessBilling", "PaymentMethod",
]


def load_data() -> tuple[pd.DataFrame, pd.Series]:
    df = pd.read_csv(DATA_PATH)
    # TotalCharges is blank only for brand-new customers (tenure == 0): they have not been billed yet.
    df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce").fillna(0.0)
    df["SeniorCitizen"] = df["SeniorCitizen"].map({0: "No", 1: "Yes"})
    y = (df["Churn"] == "Yes").astype(int)
    X = df[NUMERIC + CATEGORICAL]
    return X, y


def preprocessor(scale_numeric: bool) -> ColumnTransformer:
    numeric = StandardScaler() if scale_numeric else "passthrough"
    return ColumnTransformer([
        ("num", numeric, NUMERIC),
        ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
    ])


def evaluate(model, X_test, y_test, threshold: float = 0.5) -> dict:
    proba = model.predict_proba(X_test)[:, 1]
    pred = (proba >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_test, pred).ravel()
    return {
        "roc_auc": round(roc_auc_score(y_test, proba), 4),
        "pr_auc": round(average_precision_score(y_test, proba), 4),
        "precision": round(precision_score(y_test, pred), 4),
        "recall": round(recall_score(y_test, pred), 4),
        "f1": round(f1_score(y_test, pred), 4),
        "threshold": threshold,
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }


def top_features(pipeline: Pipeline, n: int = 10) -> list[dict]:
    names = pipeline.named_steps["prep"].get_feature_names_out()
    gains = pipeline.named_steps["model"].feature_importances_
    order = np.argsort(gains)[::-1][:n]
    return [{"feature": str(names[i]).split("__", 1)[1], "importance": round(float(gains[i]), 4)} for i in order]


def main() -> None:
    X, y = load_data()
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=SEED)
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    print(f"Train: {len(X_train)}  Test: {len(X_test)}  Churn rate: {y.mean():.3f}")

    # 1) Baseline: logistic regression with class weighting.
    logreg = Pipeline([
        ("prep", preprocessor(scale_numeric=True)),
        ("model", LogisticRegression(max_iter=2000, class_weight="balanced")),
    ]).fit(X_train, y_train)

    # 2) XGBoost, tuned with cross-validated random search on the training set only.
    pos_weight = (y_train == 0).sum() / (y_train == 1).sum()
    xgb = Pipeline([
        ("prep", preprocessor(scale_numeric=False)),
        ("model", XGBClassifier(
            objective="binary:logistic", eval_metric="logloss", tree_method="hist",
            scale_pos_weight=pos_weight, random_state=SEED, n_jobs=-1,
        )),
    ])
    search = RandomizedSearchCV(
        xgb,
        param_distributions={
            "model__n_estimators": [200, 300, 500],
            "model__max_depth": [2, 3, 4, 5],
            "model__learning_rate": [0.02, 0.05, 0.1],
            "model__subsample": [0.7, 0.85, 1.0],
            "model__colsample_bytree": [0.6, 0.8, 1.0],
            "model__min_child_weight": [1, 3, 5],
            "model__reg_lambda": [1, 5, 10],
        },
        n_iter=30, scoring="roc_auc", cv=cv, random_state=SEED, n_jobs=-1,
    ).fit(X_train, y_train)
    best_xgb = search.best_estimator_

    results = {
        "dataset": {"rows": int(len(X)), "churn_rate": round(float(y.mean()), 4), "test_size": 0.2, "seed": SEED},
        "logistic_regression": evaluate(logreg, X_test, y_test),
        "xgboost": {
            **evaluate(best_xgb, X_test, y_test),
            "cv_roc_auc": round(float(search.best_score_), 4),
            "best_params": {k.replace("model__", ""): v for k, v in search.best_params_.items()},
            "top_features": top_features(best_xgb),
        },
    }

    for name in ("logistic_regression", "xgboost"):
        r = results[name]
        print(f"{name:20} ROC-AUC {r['roc_auc']:.3f}  PR-AUC {r['pr_auc']:.3f}  "
              f"precision {r['precision']:.3f}  recall {r['recall']:.3f}  F1 {r['f1']:.3f}")

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"pipeline": best_xgb, "features": NUMERIC + CATEGORICAL}, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Saved model to {MODEL_PATH.relative_to(ROOT)} and metrics to {METRICS_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
