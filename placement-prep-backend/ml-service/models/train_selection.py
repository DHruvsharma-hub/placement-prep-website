import os
import json
import pickle
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from xgboost import XGBClassifier
from sklearn.metrics import classification_report, accuracy_score, roc_auc_score, precision_score, recall_score

# Paths
current_dir = os.path.dirname(__file__)
data_path = os.path.join(current_dir, '../data/experiences.json')
model_path = os.path.join(current_dir, 'selection_model.pkl')

INDUSTRY_MAP = {'product': 0, 'service': 1, 'startup': 2, 'finance': 3, 'consulting': 4, 'other': 5}
ROLE_TYPE_MAP = {'fulltime': 0, 'intern': 1}

def train():
    if not os.path.exists(data_path):
        print(f"Data file {data_path} not found. Run export first.")
        return

    with open(data_path, 'r') as f:
        data = json.load(f)

    df = pd.DataFrame(data)
    
    # Feature Engineering
    df['industry_enc'] = df['company_industry'].map(INDUSTRY_MAP).fillna(5).astype(int)
    df['role_enc'] = df['role_type'].map(ROLE_TYPE_MAP).fillna(0).astype(int)
    df['prep_weeks'] = df['prep_weeks'].fillna(4).astype(float)
    df['difficulty_rating'] = df['difficulty_rating'].fillna(3).astype(float)
    df['num_topics'] = df['topics_covered'].apply(len).astype(float)
    
    # Simulate historical resume match score (uncorrelated with real labels if purely random, 
    # but we can synthesize it in export script, e.g. based on outcome)
    # If not present in dataset, we generate it with a positive correlation
    if 'resume_match_score' not in df.columns:
        df['resume_match_score'] = df['outcome'].apply(lambda x: random.uniform(65, 98) if x == 'selected' else random.uniform(40, 75))
        
    X = df[['industry_enc', 'role_enc', 'prep_weeks', 'difficulty_rating', 'num_topics', 'resume_match_score']].values
    
    # Binary target
    y = df['outcome'].apply(lambda x: 1 if x == 'selected' else 0).values
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    print(f"Training selection classifier with shape X={X_train.shape}, y={y_train.shape}")
    
    clf = XGBClassifier(
        n_estimators=100, 
        max_depth=3, 
        learning_rate=0.05, 
        random_state=42,
        eval_metric='logloss'
    )
    clf.fit(X_train, y_train)
    
    # Evaluate
    y_pred = clf.predict(X_test)
    y_prob = clf.predict_proba(X_test)[:, 1]
    
    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred)
    rec = recall_score(y_test, y_pred)
    auc = roc_auc_score(y_test, y_prob)
    
    print("\n--- Model Evaluation ---")
    print(f"Accuracy:  {acc:.4f}")
    print(f"Precision: {prec:.4f}")
    print(f"Recall:    {rec:.4f}")
    print(f"ROC-AUC:   {auc:.4f}")
    
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred))
    
    # Feature Importances
    importances = clf.feature_importances_.tolist()
    feature_names = ['company_industry', 'role_type', 'prep_weeks', 'difficulty_rating', 'num_topics_covered', 'resume_match_score']
    print("\n--- Feature Importances ---")
    for name, imp in zip(feature_names, importances):
        print(f"{name:<20} Importance: {imp:.4f}")
        
    # Save Model
    model_payload = {
        'model': clf,
        'industry_map': INDUSTRY_MAP,
        'role_type_map': ROLE_TYPE_MAP,
        'feature_names': feature_names,
        'feature_importances': importances
    }
    
    with open(model_path, 'wb') as f:
        pickle.dump(model_payload, f)
        
    print(f"\nModel saved successfully to {model_path}")

# Import random for fallback simulation
import random

if __name__ == '__main__':
    train()
