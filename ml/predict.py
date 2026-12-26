import hmac
import os
import re
from flask import Flask, request, jsonify
import pandas as pd
import joblib

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 4096
TOKEN_PATTERN = re.compile(r"[0-9a-f]{64}")

# Load the model once at startup
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'risk_priority_model.pkl')
try:
    model_pipeline = joblib.load(MODEL_PATH)
    print(f"Successfully loaded ML model from {MODEL_PATH}")
except Exception as e:
    print(f"Error loading model: {e}")
    model_pipeline = None


@app.get('/health/ready')
def readiness():
    if model_pipeline is None or not TOKEN_PATTERN.fullmatch(os.environ.get("ML_SHARED_TOKEN", "")):
        return jsonify({"status": "not_ready"}), 503
    return jsonify({"status": "ready"})


@app.route('/predict', methods=['POST'])
def predict():
    token = os.environ.get("ML_SHARED_TOKEN", "")
    if not TOKEN_PATTERN.fullmatch(token):
        return jsonify({"message": "ML prediction service unavailable."}), 503
    scheme, _, supplied = request.headers.get("Authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not TOKEN_PATTERN.fullmatch(supplied) or not hmac.compare_digest(token, supplied):
        return jsonify({"message": "Unauthorized."}), 401

    if model_pipeline is None:
        return jsonify({"message": "ML model is not loaded properly."}), 500

    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not data:
        return jsonify({"message": "No input data provided."}), 400

    categories = {"Data Security", "Financial", "Operational", "Compliance",
                  "Access Control", "Process", "Other"}
    category = data.get("category")
    if not isinstance(category, str) or category not in categories:
        return jsonify({"message": "Invalid category."}), 400

    ranges = {
        "likelihood": (1, 5), "impact": (1, 5), "affectedUsers": (1, 5),
        "financialImpact": (0, 5), "regulatoryImpact": (0, 5),
        "detectionDifficulty": (1, 5), "previousIncidents": (0, 2**53 - 1),
    }
    row = {"category": category}
    for field, (lower, upper) in ranges.items():
        value = data.get(field)
        if type(value) is not int or not lower <= value <= upper:
            return jsonify({"message": f"Invalid {field}."}), 400
        row[field] = value

    input_df = pd.DataFrame([row])

    try:
        # Predict class
        prediction = model_pipeline.predict(input_df)[0]
        
        # Predict probability
        # predict_proba returns array like [[prob_0, prob_1]]
        probas = model_pipeline.predict_proba(input_df)[0]
        escalation_prob = probas[1] # Probability of class 1 (Escalated)
        
        # Format response
        result = {
            "prediction": int(prediction),
            "priority": "High Priority" if prediction == 1 else "Normal Priority",
            "escalationProbability": int(round(escalation_prob * 100))
        }
        
        return jsonify(result)
        
    except Exception:
        app.logger.error("Prediction failed")
        return jsonify({"message": "Prediction temporarily unavailable."}), 500

if __name__ == '__main__':
    # Bind to host-assigned PORT in production, defaulting to 5001 locally
    port = int(os.environ.get("PORT", 5001))
    app.run(host='0.0.0.0', port=port)

