import os
import json
import random
import pickle
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, KFold, cross_val_score
from sklearn.multioutput import MultiOutputClassifier
from xgboost import XGBClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    classification_report, 
    accuracy_score, 
    roc_auc_score, 
    precision_score, 
    recall_score, 
    f1_score,
    confusion_matrix
)

# Paths
current_dir = os.path.dirname(__file__)
exp_data_path = os.path.join(current_dir, '../data/experiences.json')
q_data_path = os.path.join(current_dir, '../data/questions.json')

INDUSTRY_MAP = {'product': 0, 'service': 1, 'startup': 2, 'finance': 3, 'consulting': 4, 'other': 5}
ROLE_TYPE_MAP = {'fulltime': 0, 'intern': 1}
TOPICS = ['dsa', 'os', 'dbms', 'cn', 'oops', 'system_design', 'hr', 'aptitude']

def evaluate_roadmap():
    print("\n" + "="*50)
    print("            ROADMAP GENERATOR EVALUATION            ")
    print("="*50)
    
    with open(exp_data_path, 'r') as f:
        data = json.load(f)
    df = pd.DataFrame(data)
    
    # Preprocess
    df['industry_enc'] = df['company_industry'].map(INDUSTRY_MAP).fillna(5).astype(int)
    df['role_enc'] = df['role_type'].map(ROLE_TYPE_MAP).fillna(0).astype(int)
    df['prep_weeks'] = df['prep_weeks'].fillna(4).astype(float)
    
    X = df[['industry_enc', 'role_enc', 'prep_weeks']].values
    y = np.array([[1 if t in tc else 0 for t in TOPICS] for tc in df['topics_covered']])
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    print(f"Dataset Split Ratio: 80% Train / 20% Test")
    print(f"Train Set size: {len(X_train)} rows")
    print(f"Test Set size:  {len(X_test)} rows")
    
    # Train
    base_clf = XGBClassifier(n_estimators=50, max_depth=3, learning_rate=0.1, random_state=42, eval_metric='logloss')
    clf = MultiOutputClassifier(base_clf)
    clf.fit(X_train, y_train)
    
    # Predictions
    y_train_pred = clf.predict(X_train)
    y_test_pred = clf.predict(X_test)
    
    # Overfitting check & Accuracy metrics
    print("\n--- Train vs Test Accuracy per Subject ---")
    for idx, topic in enumerate(TOPICS):
        train_acc = accuracy_score(y_train[:, idx], y_train_pred[:, idx])
        test_acc = accuracy_score(y_test[:, idx], y_test_pred[:, idx])
        print(f"Subject: {topic:<15} | Train Acc: {train_acc:.4f} | Test Acc: {test_acc:.4f}")
        
    # Exact-match (subset) accuracy
    train_exact = accuracy_score(y_train, y_train_pred)
    test_exact = accuracy_score(y_test, y_test_pred)
    print(f"\nOverall exact-match (subset) Accuracy:")
    print(f"  -> Train Exact-match: {train_exact:.4f}")
    print(f"  -> Test Exact-match:  {test_exact:.4f}")
    
    # 5-Fold Cross Validation per Topic
    print("\n5-Fold Cross Validation Accuracy per Topic:")
    kf = KFold(n_splits=5, shuffle=True, random_state=42)
    for idx, topic in enumerate(TOPICS):
        scores = []
        for train_idx, val_idx in kf.split(X):
            X_tr, X_val = X[train_idx], X[val_idx]
            y_tr, y_val = y[train_idx, idx], y[val_idx, idx]
            
            # Handle single-class splits in CV folds
            if len(np.unique(y_tr)) <= 1:
                pred_label = y_tr[0]
                fold_pred = np.full(shape=y_val.shape, fill_value=pred_label)
                scores.append(accuracy_score(y_val, fold_pred))
            else:
                cv_clf = XGBClassifier(n_estimators=50, max_depth=3, learning_rate=0.1, random_state=42, eval_metric='logloss')
                cv_clf.fit(X_tr, y_tr)
                cv_pred = cv_clf.predict(X_val)
                scores.append(accuracy_score(y_val, cv_pred))
        print(f"  -> Topic: {topic:<15} | Mean Accuracy: {np.mean(scores):.4f} | Std Dev: {np.std(scores):.4f}")
    
    # Sanity checks
    print("\n--- Sanity Check Predictions ---")
    test_inputs = [
        ("Google", "fulltime", 10),
        ("TCS", "intern", 2),
        ("Deloitte", "fulltime", 6)
    ]
    
    def get_company_industry(company_name):
        name = company_name.lower()
        if any(k in name for k in ['google', 'microsoft', 'amazon', 'flipkart', 'adobe', 'apple', 'meta']):
            return 'product'
        if any(k in name for k in ['tcs', 'infosys', 'wipro', 'accenture', 'cognizant']):
            return 'service'
        if any(k in name for k in ['goldman', 'morgan', 'jpmorgan']):
            return 'finance'
        return 'consulting'

    for comp, role, weeks in test_inputs:
        ind = get_company_industry(comp)
        ind_enc = INDUSTRY_MAP[ind]
        role_enc = ROLE_TYPE_MAP[role]
        feat = np.array([[ind_enc, role_enc, float(weeks)]])
        pred = clf.predict(feat)[0]
        pred_topics = [TOPICS[i] for i in range(len(TOPICS)) if pred[i] == 1]
        print(f"Input: {comp} ({ind}) | {role} | {weeks} weeks -> Predict Topics: {pred_topics}")

def evaluate_selection():
    print("\n" + "="*50)
    print("          SELECTION PROBABILITY EVALUATION          ")
    print("="*50)
    
    with open(exp_data_path, 'r') as f:
        data = json.load(f)
    df = pd.DataFrame(data)
    
    df['industry_enc'] = df['company_industry'].map(INDUSTRY_MAP).fillna(5).astype(int)
    df['role_enc'] = df['role_type'].map(ROLE_TYPE_MAP).fillna(0).astype(int)
    df['prep_weeks'] = df['prep_weeks'].fillna(4).astype(float)
    df['difficulty_rating'] = df['difficulty_rating'].fillna(3).astype(float)
    df['num_topics'] = df['topics_covered'].apply(len).astype(float)
    
    # Simulate resume_match_score
    np.random.seed(42)
    df['resume_match_score'] = df['outcome'].apply(lambda x: random.uniform(65, 98) if x == 'selected' else random.uniform(40, 75))
    
    X = df[['industry_enc', 'role_enc', 'prep_weeks', 'difficulty_rating', 'num_topics', 'resume_match_score']].values
    y = df['outcome'].apply(lambda x: 1 if x == 'selected' else 0).values
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    print(f"Dataset Split Ratio: 80% Train / 20% Test")
    print(f"Train Set size: {len(X_train)} rows")
    print(f"Test Set size:  {len(X_test)} rows")
    
    # Train
    clf = XGBClassifier(n_estimators=100, max_depth=3, learning_rate=0.05, random_state=42, eval_metric='logloss')
    clf.fit(X_train, y_train)
    
    y_train_pred = clf.predict(X_train)
    y_test_pred = clf.predict(X_test)
    y_test_prob = clf.predict_proba(X_test)[:, 1]
    
    # Overfitting check
    train_acc = accuracy_score(y_train, y_train_pred)
    test_acc = accuracy_score(y_test, y_test_pred)
    print(f"\nOverfitting Check:")
    print(f"  -> Train Accuracy: {train_acc:.4f}")
    print(f"  -> Test Accuracy:  {test_acc:.4f}")
    
    # Metrics
    prec = precision_score(y_test, y_test_pred)
    rec = recall_score(y_test, y_test_pred)
    f1 = f1_score(y_test, y_test_pred)
    auc = roc_auc_score(y_test, y_test_prob)
    
    print("\n--- Test Set Metrics ---")
    print(f"Accuracy:  {test_acc:.4f}")
    print(f"Precision: {prec:.4f}")
    print(f"Recall:    {rec:.4f}")
    print(f"F1 Score:  {f1:.4f}")
    print(f"ROC-AUC:   {auc:.4f}")
    
    # 5-Fold Cross Validation
    scores = cross_val_score(clf, X, y, cv=5, scoring='accuracy')
    print(f"\n5-Fold Cross Validation Accuracy:")
    print(f"  -> Fold Scores: {[round(s, 4) for s in scores]}")
    print(f"  -> Mean Score:  {np.mean(scores):.4f}")
    print(f"  -> Std Dev:     {np.std(scores):.4f}")
    
    # Sanity checks
    print("\n--- Sanity Check Predictions ---")
    test_inputs = [
        # industry, role, prep_weeks, diff, num_topics, resume_match
        ("product", "fulltime", 12, 4.5, 7, 90.0),
        ("service", "intern", 2, 2.0, 2, 50.0),
        ("product", "intern", 4, 4.0, 4, 75.0)
    ]
    for ind, role, weeks, diff, num_t, res_s in test_inputs:
        ind_enc = INDUSTRY_MAP[ind]
        role_enc = ROLE_TYPE_MAP[role]
        feat = np.array([[ind_enc, role_enc, weeks, diff, num_t, res_s]])
        prob = clf.predict_proba(feat)[0][1]
        print(f"Input: {ind:<10} | {role:<8} | {weeks:<2} wks | Diff: {diff} | Topics: {num_t} | Resume: {res_s}% -> Predict Prob: {prob*100:.1f}%")

def evaluate_difficulty():
    print("\n" + "="*50)
    print("          QUESTION DIFFICULTY EVALUATION          ")
    print("="*50)
    
    with open(q_data_path, 'r') as f:
        data = json.load(f)
    df = pd.DataFrame(data)
    
    X = df['text'].values
    y = df['difficulty'].values
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    print(f"Dataset Split Ratio: 80% Train / 20% Test")
    print(f"Train Set size: {len(X_train)} rows")
    print(f"Test Set size:  {len(X_test)} rows")
    
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(max_features=2500, stop_words='english', ngram_range=(1, 2))),
        ('clf', LogisticRegression(max_iter=1000, C=1.0, random_state=42))
    ])
    pipeline.fit(X_train, y_train)
    
    y_train_pred = pipeline.predict(X_train)
    y_test_pred = pipeline.predict(X_test)
    
    # Overfitting Check
    train_acc = accuracy_score(y_train, y_train_pred)
    test_acc = accuracy_score(y_test, y_test_pred)
    print(f"\nOverfitting Check:")
    print(f"  -> Train Accuracy: {train_acc:.4f}")
    print(f"  -> Test Accuracy:  {test_acc:.4f}")
    
    print("\nClassification Report (Held-out Test set):")
    print(classification_report(y_test, y_test_pred))
    
    print("Confusion Matrix:")
    labels = sorted(list(set(y)))
    cm = confusion_matrix(y_test, y_test_pred, labels=labels)
    print("Labels:", labels)
    print(cm)
    
    # 5-Fold Cross Validation
    scores = cross_val_score(pipeline, X, y, cv=5, scoring='accuracy')
    print(f"\n5-Fold Cross Validation Accuracy:")
    print(f"  -> Fold Scores: {[round(s, 4) for s in scores]}")
    print(f"  -> Mean Score:  {np.mean(scores):.4f}")
    print(f"  -> Std Dev:     {np.std(scores):.4f}")
    
    # Sanity checks
    print("\n--- Sanity Check Predictions ---")
    test_inputs = [
        "Implement a Trie data structure with insert, search, and startsWith methods.",
        "Explain the difference between a process and a thread in operating systems.",
        "Tell me about a time you worked in a group and resolved a conflict."
    ]
    for text in test_inputs:
        probs = pipeline.predict_proba([text])[0]
        classes = pipeline.classes_
        max_idx = np.argmax(probs)
        print(f"Text: \"{text[:45]}...\" -> Predict: {classes[max_idx]} ({probs[max_idx]*100:.1f}% confidence)")

if __name__ == '__main__':
    evaluate_roadmap()
    evaluate_selection()
    evaluate_difficulty()
