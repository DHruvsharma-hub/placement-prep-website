import os
import json
import pickle
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.multioutput import MultiOutputClassifier
from xgboost import XGBClassifier
from sklearn.metrics import classification_report, accuracy_score

# Paths
current_dir = os.path.dirname(__file__)
data_path = os.path.join(current_dir, '../data/experiences.json')
model_path = os.path.join(current_dir, 'roadmap_model.pkl')

INDUSTRY_MAP = {'product': 0, 'service': 1, 'startup': 2, 'finance': 3, 'consulting': 4, 'other': 5}
ROLE_TYPE_MAP = {'fulltime': 0, 'intern': 1}
TOPICS = ['dsa', 'os', 'dbms', 'cn', 'oops', 'system_design', 'hr', 'aptitude']

def train():
    if not os.path.exists(data_path):
        print(f"Data file {data_path} not found. Run export first.")
        return

    with open(data_path, 'r') as f:
        data = json.load(f)

    df = pd.DataFrame(data)
    
    # Process features
    df['industry_enc'] = df['company_industry'].map(INDUSTRY_MAP).fillna(5).astype(int)
    df['role_enc'] = df['role_type'].map(ROLE_TYPE_MAP).fillna(0).astype(int)
    df['prep_weeks'] = df['prep_weeks'].fillna(4).astype(float)
    
    X = df[['industry_enc', 'role_enc', 'prep_weeks']].values
    
    # Process multi-label targets
    y_list = []
    for index, row in df.iterrows():
        tc = row['topics_covered']
        binary_label = [1 if topic in tc else 0 for topic in TOPICS]
        y_list.append(binary_label)
        
    y = np.array(y_list)
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print(f"Training roadmap classifier with shape X={X_train.shape}, y={y_train.shape}")
    
    # Multi-label classifier with XGBoost
    base_clf = XGBClassifier(n_estimators=50, max_depth=3, learning_rate=0.1, random_state=42, eval_metric='logloss')
    clf = MultiOutputClassifier(base_clf)
    clf.fit(X_train, y_train)
    
    # Evaluate
    y_pred = clf.predict(X_test)
    
    print("\n--- Model Evaluation ---")
    for idx, topic in enumerate(TOPICS):
        acc = accuracy_score(y_test[:, idx], y_pred[:, idx])
        print(f"Topic: {topic:<15} Accuracy: {acc:.4f}")
        # print(classification_report(y_test[:, idx], y_pred[:, idx], zero_division=0))
        
    # Extract Feature Importances
    # We can average feature importances across all estimators
    importances = np.mean([est.feature_importances_ for est in clf.estimators_], axis=0)
    print("\n--- Average Feature Importances ---")
    feature_names = ['company_industry', 'role_type', 'prep_weeks']
    for name, imp in zip(feature_names, importances):
        print(f"{name:<18} Importance: {imp:.4f}")
        
    # Save Model
    model_payload = {
        'model': clf,
        'industry_map': INDUSTRY_MAP,
        'role_type_map': ROLE_TYPE_MAP,
        'topics': TOPICS,
        'feature_names': feature_names,
        'feature_importances': importances.tolist()
    }
    
    with open(model_path, 'wb') as f:
        pickle.dump(model_payload, f)
        
    print(f"\nModel saved successfully to {model_path}")

if __name__ == '__main__':
    train()
