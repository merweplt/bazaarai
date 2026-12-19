"""Request schema for the churn endpoint.

The fields mirror the features the churn model was trained on (IBM Telco Customer Churn),
so a request can be scored without any guessing. Allowed values match the training data.
"""
from typing import Literal

from pydantic import BaseModel, Field

YesNo = Literal["Yes", "No"]
InternetAddon = Literal["Yes", "No", "No internet service"]


class ChurnInput(BaseModel):
    # Identity: only used for the KVKK-masked response, never sent to the model.
    customer_id: str
    name: str
    email: str

    # Account and billing
    tenure: int = Field(ge=0, description="Months the customer has stayed")
    monthly_charges: float = Field(ge=0)
    total_charges: float = Field(ge=0)
    contract: Literal["Month-to-month", "One year", "Two year"]
    paperless_billing: YesNo
    payment_method: Literal[
        "Electronic check",
        "Mailed check",
        "Bank transfer (automatic)",
        "Credit card (automatic)",
    ]

    # Demographics
    gender: Literal["Female", "Male"]
    senior_citizen: YesNo
    partner: YesNo
    dependents: YesNo

    # Services
    phone_service: YesNo
    multiple_lines: Literal["Yes", "No", "No phone service"]
    internet_service: Literal["DSL", "Fiber optic", "No"]
    online_security: InternetAddon
    online_backup: InternetAddon
    device_protection: InternetAddon
    tech_support: InternetAddon
    streaming_tv: InternetAddon
    streaming_movies: InternetAddon

    def model_features(self) -> dict:
        """Return the features under the column names the trained pipeline expects."""
        return {
            "tenure": self.tenure,
            "MonthlyCharges": self.monthly_charges,
            "TotalCharges": self.total_charges,
            "gender": self.gender,
            "SeniorCitizen": self.senior_citizen,
            "Partner": self.partner,
            "Dependents": self.dependents,
            "PhoneService": self.phone_service,
            "MultipleLines": self.multiple_lines,
            "InternetService": self.internet_service,
            "OnlineSecurity": self.online_security,
            "OnlineBackup": self.online_backup,
            "DeviceProtection": self.device_protection,
            "TechSupport": self.tech_support,
            "StreamingTV": self.streaming_tv,
            "StreamingMovies": self.streaming_movies,
            "Contract": self.contract,
            "PaperlessBilling": self.paperless_billing,
            "PaymentMethod": self.payment_method,
        }
