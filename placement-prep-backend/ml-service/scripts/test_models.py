"""
test_models.py — Regression safety net for all serialized ML models.
Run with: python -m pytest scripts/test_models.py -v
"""
import os
import pickle
import numpy as np
import pytest

MODELS_DIR = os.path.join(os.path.dirname(__file__), '../models')


class TestRoadmapModel:
    @pytest.fixture(autouse=True)
    def load_model(self):
        model_path = os.path.join(MODELS_DIR, 'roadmap_model.pkl')
        assert os.path.exists(model_path), f"Model file not found: {model_path}"
        with open(model_path, 'rb') as f:
            self.payload = pickle.load(f)
        self.clf = self.payload['model']

    def test_prediction_shape(self):
        # product, fulltime, 8 weeks
        feat = np.array([[0, 0, 8.0]])
        pred = self.clf.predict(feat)
        assert pred.shape == (1, 8), f"Expected shape (1,8), got {pred.shape}"

    def test_prediction_binary(self):
        feat = np.array([[1, 1, 4.0]])
        pred = self.clf.predict(feat)[0]
        assert all(v in [0, 1] for v in pred), "All predictions must be 0 or 1"

    def test_payload_keys(self):
        required = ['model', 'industry_map', 'role_type_map', 'topics', 'feature_names']
        for key in required:
            assert key in self.payload, f"Missing key: {key}"

    def test_topics_list(self):
        assert len(self.payload['topics']) == 8


class TestSelectionModel:
    @pytest.fixture(autouse=True)
    def load_model(self):
        model_path = os.path.join(MODELS_DIR, 'selection_model.pkl')
        assert os.path.exists(model_path), f"Model file not found: {model_path}"
        with open(model_path, 'rb') as f:
            self.payload = pickle.load(f)
        self.clf = self.payload['model']

    def test_prediction_probability_range(self):
        feat = np.array([[0, 0, 8.0, 4.0, 5.0, 75.0]])
        prob = self.clf.predict_proba(feat)[0][1]
        assert 0.0 <= prob <= 1.0, f"Probability {prob} out of range [0,1]"

    def test_prediction_class(self):
        feat = np.array([[1, 1, 2.0, 2.0, 2.0, 50.0]])
        pred = self.clf.predict(feat)[0]
        assert pred in [0, 1], f"Expected 0 or 1, got {pred}"

    def test_feature_names(self):
        assert len(self.payload['feature_names']) == 6

    def test_payload_keys(self):
        required = ['model', 'industry_map', 'role_type_map', 'feature_names', 'feature_importances']
        for key in required:
            assert key in self.payload, f"Missing key: {key}"


class TestDifficultyModel:
    @pytest.fixture(autouse=True)
    def load_model(self):
        model_path = os.path.join(MODELS_DIR, 'difficulty_model.pkl')
        assert os.path.exists(model_path), f"Model file not found: {model_path}"
        with open(model_path, 'rb') as f:
            self.pipeline = pickle.load(f)

    def test_prediction_class(self):
        pred = self.pipeline.predict(["Implement a binary search tree"])[0]
        assert pred in ['easy', 'medium', 'hard'], f"Unexpected class: {pred}"

    def test_prediction_probability_shape(self):
        probs = self.pipeline.predict_proba(["Design a URL shortener"])[0]
        assert len(probs) == 3, f"Expected 3 class probabilities, got {len(probs)}"

    def test_probability_sums_to_one(self):
        probs = self.pipeline.predict_proba(["What is an array?"])[0]
        assert abs(sum(probs) - 1.0) < 0.01, f"Probabilities sum to {sum(probs)}"

    def test_classes_attribute(self):
        classes = self.pipeline.classes_
        assert set(classes) == {'easy', 'medium', 'hard'}
