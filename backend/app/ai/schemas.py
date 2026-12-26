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
    name: str = Field(min_length=1)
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
        return {column: getattr(self, field) for field, column in FIELD_TO_COLUMN.items()}


class ChurnBatchInput(BaseModel):
    customers: list[ChurnInput] = Field(min_length=1, max_length=1000)


# API field name -> column name used when the model was trained.
FIELD_TO_COLUMN = {
    "tenure": "tenure",
    "monthly_charges": "MonthlyCharges",
    "total_charges": "TotalCharges",
    "gender": "gender",
    "senior_citizen": "SeniorCitizen",
    "partner": "Partner",
    "dependents": "Dependents",
    "phone_service": "PhoneService",
    "multiple_lines": "MultipleLines",
    "internet_service": "InternetService",
    "online_security": "OnlineSecurity",
    "online_backup": "OnlineBackup",
    "device_protection": "DeviceProtection",
    "tech_support": "TechSupport",
    "streaming_tv": "StreamingTV",
    "streaming_movies": "StreamingMovies",
    "contract": "Contract",
    "paperless_billing": "PaperlessBilling",
    "payment_method": "PaymentMethod",
}
COLUMN_TO_FIELD = {column: field for field, column in FIELD_TO_COLUMN.items()}
