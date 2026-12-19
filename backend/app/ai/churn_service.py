from pathlib import Path

import joblib
import pandas as pd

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
        if not self.is_ready:
            raise ModelNotLoadedError(
                f"Churn model not found at {self.model_path}. Run `python ml/train_churn.py` first."
            )
        row = pd.DataFrame([features], columns=self.features)
        return float(self.pipeline.predict_proba(row)[0, 1])

    def generate_strategy(self, risk_score: float) -> dict:
        """
        Risk skoruna göre yapay zekâ tabanlı kişiselleştirilmiş kampanya stratejisi üretir.
        """
        if risk_score >= 0.7:
            return {
                "status": "Yüksek Risk",
                "action": "Kritik Kayıp Riski! Müşteriye özel %30 indirimli yıllık sadakat paketi tanımlayın ve müşteri temsilcisini yönlendirin."
            }
        elif risk_score >= 0.4:
            return {
                "status": "Orta Risk",
                "action": "Etkileşim Azalmış. Yeni özellikleri tanıtan kişiselleştirilmiş bir ürün turu e-postası tetikleyin."
            }
        else:
            return {
                "status": "Güvenli Alan",
                "action": "Müşteri memnuniyeti yüksek. Çapraz satış (cross-sell) fırsatları için premium modülleri önerin."
            }
