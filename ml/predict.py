import os
from flask import Flask, request, jsonify
import pandas as pd
import joblib

app = Flask(__name__)

# Load the model once at startup
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'risk_priority_model.pkl')
try:
    model_pipeline = joblib.load(MODEL_PATH)
    print(f"Successfully loaded ML model from {MODEL_PATH}")
except Exception as e:
    print(f"Error loading model: {e}")
    model_pipeline = None

@app.route('/predict', methods=['POST'])
def predict():
    if model_pipeline is None:
        return jsonify({"message": "ML model is not loaded properly."}), 500

    data = request.json
    if not isinstance(data, dict) or not data:
        return jsonify({"message": "No input data provided."}), 400

    # The pipeline expects a DataFrame with these columns:
    # category, likelihood, impact, affectedUsers, financialImpact, regulatoryImpact, detectionDifficulty, previousIncidents
    expected_fields = [
        "category", "likelihood", "impact", "affectedUsers", 
        "financialImpact", "regulatoryImpact", "detectionDifficulty", "previousIncidents"
    ]
    
    # Simple validation to ensure all fields are present
    for field in expected_fields:
        if field not in data:
            return jsonify({"message": f"Missing required field: {field}"}), 400
            
    # Convert input to DataFrame (one row)
    input_df = pd.DataFrame([data])
    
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

