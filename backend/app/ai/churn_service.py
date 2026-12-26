from pathlib import Path

import joblib
import pandas as pd
import xgboost as xgb

from app.ai.schemas import COLUMN_TO_FIELD

# Trained by ml/train_churn.py: preprocessing + XGBoost in one scikit-learn pipeline.
MODEL_PATH = Path(__file__).resolve().parent / "models" / "churn_xgb.joblib"
MODEL_VERSION = "xgboost-telco-v1"


class ModelNotLoadedError(RuntimeError):
    """Raised when a prediction is requested but the trained model file is missing."""


class ChurnPredictionService:
    def __init__(self, model_path: Path = MODEL_PATH):
        self.model_path = Path(model_path)
        self.pipeline = None
        self.features: list[str] = []
        if self.model_path.exists():
            bundle = joblib.load(self.model_path)
            self.pipeline = bundle["pipeline"]
            self.features = bundle["features"]

    @property
    def is_ready(self) -> bool:
        return self.pipeline is not None

    def anonymize_data(self, customer_data: dict) -> dict:
        """
        SaaS mimarisine uygun KVKK anonimleştirme motoru.
        Şirketlerin hassas müşteri bilgilerini maskeler.
        """
        masked_data = customer_data.copy()
        if "email" in masked_data:
            masked_data["email"] = "******" + masked_data["email"][-10:]
        if "name" in masked_data:
            masked_data["name"] = masked_data["name"][0] + "*** " + "Özellik Maskelendi"
        return masked_data

    def predict_risk(self, features: dict) -> float:
        """
        Eğitilmiş XGBoost modeline müşteri özelliklerini verip terk (churn) olasılığını döndürür.
        `features` must use the training column names (see ChurnInput.model_features).
        """
        return self.predict_risks([features])[0]

    def predict_risks(self, rows: list[dict]) -> list[float]:
        """Score many customers with a single model call; the order of `rows` is kept."""
        if not self.is_ready:
            raise ModelNotLoadedError(
                f"Churn model not found at {self.model_path}. Run `python ml/train_churn.py` first."
            )
        frame = pd.DataFrame(rows, columns=self.features)
        return [float(p) for p in self.pipeline.predict_proba(frame)[:, 1]]

    def explain_risk(self, features: dict, top_n: int = 5) -> list[dict]:
        """
        Bu müşterinin skorunu en çok etkileyen faktörler (SHAP değerleri).

        Uses XGBoost's built-in TreeSHAP (pred_contribs), so no extra dependency is needed.
        One-hot columns are summed back into the original feature, so each factor is one
        API field. `impact` is in log-odds: positive raises churn risk, negative lowers it.
        """
        if not self.is_ready:
            raise ModelNotLoadedError(f"Churn model not found at {self.model_path}.")
        prep = self.pipeline.named_steps["prep"]
        booster = self.pipeline.named_steps["model"].get_booster()
        transformed = prep.transform(self._row(features))
        contribs = booster.predict(xgb.DMatrix(transformed), pred_contribs=True)[0][:-1]  # last = bias

        impact_by_column: dict[str, float] = {}
        for name, value in zip(prep.get_feature_names_out(), contribs):
            column = self._source_column(name.split("__", 1)[1])
            impact_by_column[column] = impact_by_column.get(column, 0.0) + float(value)

        ranked = sorted(impact_by_column.items(), key=lambda item: abs(item[1]), reverse=True)
        return [
            {
                "feature": COLUMN_TO_FIELD[column],
                "value": features[column],
                "impact": round(impact, 3),
                "effect": "increases_risk" if impact > 0 else "decreases_risk",
            }
            for column, impact in ranked[:top_n]
        ]

    def _row(self, features: dict) -> pd.DataFrame:
        return pd.DataFrame([features], columns=self.features)

    def _source_column(self, encoded_name: str) -> str:
        """Map an encoded column such as 'Contract_Two year' back to 'Contract'."""
        if encoded_name in self.features:
            return encoded_name
        return max((c for c in self.features if encoded_name.startswith(c + "_")), key=len)

    @staticmethod
    def risk_level(risk_score: float) -> str:
        if risk_score >= 0.7:
            return "high"
        if risk_score >= 0.4:
            return "medium"
        return "low"

    def generate_strategy(self, risk_score: float) -> dict:
        """
        Risk skoruna göre yapay zekâ tabanlı kişiselleştirilmiş kampanya stratejisi üretir.
        """
        level = self.risk_level(risk_score)
        if level == "high":
            return {
                "status": "Yüksek Risk",
                "action": "Kritik Kayıp Riski! Müşteriye özel %30 indirimli yıllık sadakat paketi tanımlayın ve müşteri temsilcisini yönlendirin."
            }
        elif level == "medium":
            return {
                "status": "Orta Risk",
                "action": "Etkileşim Azalmış. Yeni özellikleri tanıtan kişiselleştirilmiş bir ürün turu e-postası tetikleyin."
            }
        else:
            return {
                "status": "Güvenli Alan",
                "action": "Müşteri memnuniyeti yüksek. Çapraz satış (cross-sell) fırsatları için premium modülleri önerin."
            }
