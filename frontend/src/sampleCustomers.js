// Fictional customers used to demo the churn API. The fields match ChurnInput in
// backend/app/ai/schemas.py.
const noInternetAddons = {
  online_security: 'No internet service',
  online_backup: 'No internet service',
  device_protection: 'No internet service',
  tech_support: 'No internet service',
  streaming_tv: 'No internet service',
  streaming_movies: 'No internet service',
};

export const sampleCustomers = [
  {
    customer_id: 'DEMO-1', name: 'Örnek Müşteri A', email: 'a@example.com',
    tenure: 2, monthly_charges: 80, total_charges: 160,
    contract: 'Month-to-month', paperless_billing: 'Yes', payment_method: 'Electronic check',
    gender: 'Female', senior_citizen: 'No', partner: 'No', dependents: 'No',
    phone_service: 'Yes', multiple_lines: 'No', internet_service: 'Fiber optic',
    online_security: 'No', online_backup: 'No', device_protection: 'No',
    tech_support: 'No', streaming_tv: 'No', streaming_movies: 'No',
  },
  {
    customer_id: 'DEMO-2', name: 'Örnek Müşteri B', email: 'b@example.com',
    tenure: 14, monthly_charges: 60, total_charges: 840,
    contract: 'Month-to-month', paperless_billing: 'Yes', payment_method: 'Mailed check',
    gender: 'Male', senior_citizen: 'No', partner: 'Yes', dependents: 'No',
    phone_service: 'Yes', multiple_lines: 'No', internet_service: 'DSL',
    online_security: 'No', online_backup: 'Yes', device_protection: 'No',
    tech_support: 'No', streaming_tv: 'Yes', streaming_movies: 'No',
  },
  {
    customer_id: 'DEMO-3', name: 'Örnek Müşteri C', email: 'c@example.com',
    tenure: 60, monthly_charges: 25, total_charges: 1500,
    contract: 'Two year', paperless_billing: 'No', payment_method: 'Credit card (automatic)',
    gender: 'Female', senior_citizen: 'No', partner: 'Yes', dependents: 'Yes',
    phone_service: 'Yes', multiple_lines: 'No', internet_service: 'No',
    ...noInternetAddons,
  },
];
