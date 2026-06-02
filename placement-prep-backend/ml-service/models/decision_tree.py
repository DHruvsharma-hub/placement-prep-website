"""
Decision Tree model for predicting important preparation topics
based on company, role, and available prep time.
"""
import os
import pickle
import numpy as np
from sklearn.tree import DecisionTreeClassifier
from sklearn.preprocessing import LabelEncoder

TOPICS = ['dsa', 'os', 'dbms', 'cn', 'oops', 'system_design', 'hr', 'aptitude']
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'decision_tree.pkl')

# Heuristic training data: [company_type, role_type, prep_weeks] -> top 3 topics
TRAINING_DATA = [
    # product companies, SWE full-time, 8+ weeks
    [0, 0, 3, 0, 1, 0],  # dsa
    [0, 0, 3, 0, 1, 5],  # system_design
    [0, 0, 3, 0, 1, 4],  # oops
    # product companies, intern, 4 weeks
    [0, 1, 2, 0, 1, 0],  # dsa
    [0, 1, 2, 0, 1, 4],  # oops
    [0, 1, 2, 0, 1, 7],  # aptitude
    # service companies, fulltime, 4 weeks
    [1, 0, 2, 1, 0, 2],  # dbms
    [1, 0, 2, 1, 0, 1],  # os
    [1, 0, 2, 1, 0, 3],  # cn
    # startup, fulltime
    [2, 0, 2, 2, 0, 5],  # system_design
    [2, 0, 2, 2, 0, 0],  # dsa
    [2, 0, 2, 2, 0, 6],  # hr
]

COMPANY_TYPE_MAP = {'product': 0, 'service': 1, 'startup': 2, 'finance': 3, 'consulting': 4}
ROLE_TYPE_MAP = {'fulltime': 0, 'intern': 1}


def get_company_type(company_name):
    name = company_name.lower()
    if any(k in name for k in ['google', 'microsoft', 'amazon', 'flipkart', 'adobe', 'apple', 'meta']):
        return 0  # product
    if any(k in name for k in ['tcs', 'infosys', 'wipro', 'accenture', 'cognizant']):
        return 1  # service
    if any(k in name for k in ['goldman', 'morgan', 'jpmorgan', 'deloitte']):
        return 3  # finance
    return 2  # default startup


def _build_model():
    X = [[row[0], row[1], row[2], row[3], row[4]] for row in TRAINING_DATA]
    y = [row[5] for row in TRAINING_DATA]
    clf = DecisionTreeClassifier(max_depth=4, random_state=42)
    clf.fit(X, y)
    return clf


def predict_topics(company, role, prep_weeks):
    company_type = get_company_type(company)
    role_type = ROLE_TYPE_MAP.get(role.lower(), 0)
    weeks_bucket = 0 if prep_weeks <= 2 else (1 if prep_weeks <= 4 else (2 if prep_weeks <= 6 else 3))

    try:
        if os.path.exists(MODEL_PATH):
            with open(MODEL_PATH, 'rb') as f:
                clf = pickle.load(f)
        else:
            clf = _build_model()
            with open(MODEL_PATH, 'wb') as f:
                pickle.dump(clf, f)

        predictions = []
        seen = set()
        # Vary input slightly to get top-3 diverse topics
        for noise in [0, 1, 2]:
            feat = [[company_type, role_type, weeks_bucket, noise % 3, (noise + 1) % 2]]
            pred = clf.predict(feat)[0]
            if pred not in seen:
                seen.add(pred)
                predictions.append(TOPICS[pred] if pred < len(TOPICS) else 'dsa')
            if len(predictions) >= 3:
                break

        return predictions

    except Exception:
        # Fallback heuristic
        if company_type == 1:  # service
            return ['dbms', 'os', 'cn']
        elif prep_weeks <= 2:
            return ['dsa', 'aptitude', 'hr']
        else:
            return ['dsa', 'system_design', 'oops']
