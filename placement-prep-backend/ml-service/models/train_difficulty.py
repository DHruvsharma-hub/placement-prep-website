import os
import json
import pickle
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, accuracy_score, confusion_matrix

# Paths
current_dir = os.path.dirname(__file__)
data_path = os.path.join(current_dir, '../data/questions.json')
model_path = os.path.join(current_dir, 'difficulty_model.pkl')

def train():
    if not os.path.exists(data_path):
        print(f"Data file {data_path} not found. Run export first.")
        return

    with open(data_path, 'r') as f:
        data = json.load(f)

    df = pd.DataFrame(data)
    
    # Process inputs
    X = df['text'].values
    y = df['difficulty'].values
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    print(f"Training difficulty classifier with shape X={X_train.shape}, y={y_train.shape}")
    
    # Pipeline
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(max_features=2500, stop_words='english', ngram_range=(1, 2))),
        ('clf', LogisticRegression(max_iter=1000, C=1.0, random_state=42))
    ])
    
    pipeline.fit(X_train, y_train)
    
    # Evaluate
    y_pred = pipeline.predict(X_test)
    
    acc = accuracy_score(y_test, y_pred)
    print(f"\nOverall Accuracy: {acc:.4f}")
    
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred))
    
    print("Confusion Matrix:")
    labels = sorted(list(set(y)))
    cm = confusion_matrix(y_test, y_pred, labels=labels)
    print("Labels:", labels)
    print(cm)
    
    # Try to plot and save confusion matrix using matplotlib if available
    try:
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        import seaborn as sns
        
        plt.figure(figsize=(6, 5))
        sns.heatmap(cm, annot=True, fmt='d', xticklabels=labels, yticklabels=labels, cmap='Blues')
        plt.title('Confusion Matrix - Question Difficulty Predictor')
        plt.ylabel('Actual')
        plt.xlabel('Predicted')
        
        fig_path = os.path.join(current_dir, 'difficulty_confusion_matrix.png')
        plt.savefig(fig_path)
        plt.close()
        print(f"Saved confusion matrix plot to {fig_path}")
    except Exception as e:
        print(f"Could not save confusion matrix plot: {e}")
        
    # Save Model
    with open(model_path, 'wb') as f:
        pickle.dump(pipeline, f)
        
    print(f"\nModel saved successfully to {model_path}")

if __name__ == '__main__':
    train()
