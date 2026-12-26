import unittest
from unittest.mock import Mock, patch

import predict


class PredictionContract(unittest.TestCase):
    def setUp(self):
        self.client = predict.app.test_client()
        self.row = dict(category="Operational", likelihood=3, impact=4, affectedUsers=1,
                        financialImpact=0, regulatoryImpact=0, detectionDifficulty=1,
                        previousIncidents=0)

    def test_saved_model(self):
        result = self.client.post("/predict", json=self.row)
        self.assertEqual(result.status_code, 200)
        self.assertIn(result.json["prediction"], [0, 1])
        self.assertTrue(0 <= result.json["escalationProbability"] <= 100)

    def test_readiness_requires_the_saved_model(self):
        ready = self.client.get("/health/ready")
        self.assertEqual(ready.status_code, 200)
        self.assertEqual(ready.json, {"status": "ready"})

        with patch.object(predict, "model_pipeline", None):
            unavailable = self.client.get("/health/ready")
        self.assertEqual(unavailable.status_code, 503)
        self.assertEqual(unavailable.json, {"status": "not_ready"})

    def test_invalid_payload(self):
        for data in ([], {}, {"category": "Other"}):
            self.assertEqual(self.client.post("/predict", json=data).status_code, 400)

    def test_invalid_feature_values_and_malformed_json(self):
        for change in ({"category": "Unknown"}, {"category": []}, {"impact": 0},
                       {"financialImpact": -1}, {"regulatoryImpact": True},
                       {"likelihood": 1.5}, {"previousIncidents": 2**53}):
            with self.subTest(change=change):
                result = self.client.post("/predict", json={**self.row, **change})
                self.assertEqual(result.status_code, 400)
        result = self.client.post("/predict", data="{", content_type="application/json")
        self.assertEqual(result.status_code, 400)
        self.assertEqual(result.json["message"], "No input data provided.")

    def test_prediction_failure(self):
        pipeline = Mock()
        pipeline.predict.side_effect = RuntimeError("internal diagnostic")
        with patch.object(predict, "model_pipeline", pipeline):
            result = self.client.post("/predict", json=self.row)
            self.assertEqual(result.status_code, 500)
            self.assertEqual(result.json, {"message": "Prediction temporarily unavailable."})
