# PrepNest ML Sidecar Service

A Flask-based microservice that runs specialized Machine Learning classification and Natural Language Processing pipelines for the PrepNest placement platform.

---

## 🛠️ Setup and Installation

1. Make sure Python 3.9+ is installed.
2. Initialize virtual environment and install dependencies:
   ```bash
   python -m venv venv
   .\venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Download spaCy English weights:
   ```bash
   python -m spacy download en_core_web_sm
   ```

---

## 💾 Data Export & Training Pipeline

### 1. Export Training Data from MongoDB
This script connects to MongoDB, extracts real questions and experiences, and automatically augments them with realistic synthetic records if the dataset is below 200 records.
```bash
python scripts/export_training_data.py
```
*Outputs: `data/questions.json` and `data/experiences.json`*

### 2. Train Models
Run the training scripts to fit and serialize the models:
* **Roadmap Generator (Multi-label XGBoost)**:
  ```bash
  python models/train_roadmap.py
  ```
* **Question Difficulty Predictor (TF-IDF + Logistic Regression)**:
  ```bash
  python models/train_difficulty.py
  ```
* **Selection Probability Model (XGBoost Binary Classifier)**:
  ```bash
  python models/train_selection.py
  ```

---

## 🚀 Running the Service

Start the Flask server on port `5001`:
```bash
python app.py
```

---

## 🧠 Endpoints Reference

### 1. Roadmap Prediction
* **Endpoint**: `POST /predict/roadmap`
* **Request**:
  ```json
  {
    "company": "Google",
    "role": "fulltime",
    "prep_weeks": 8,
    "top_questions": []
  }
  ```
* **Response**:
  ```json
  {
    "predicted_topics": ["dsa", "system_design", "oops"],
    "feature_importance_explanation": {
      "company_industry": 0.6014,
      "role_type": 0.0498,
      "prep_weeks": 0.2238
    },
    "weekly_schedule": [ ... ],
    "model_used": "xgboost_multioutput_model"
  }
  ```

### 2. Resume Skill Matcher
* **Endpoint**: `POST /predict/resume-match`
* **Request** (Accepts user skills list or file path/URL to parse PDF resume):
  ```json
  {
    "company": "Amazon",
    "role": "SDE",
    "expected_topics": ["dsa", "react", "git"],
    "resume_path": "C:\\path\\to\\resume.pdf"
  }
  ```
* **Response**:
  ```json
  {
    "match_score": 51.5,
    "matched": ["git", "react"],
    "missing": ["dsa"],
    "model_used": "sentence_bert_all_minilm"
  }
  ```

### 3. Question Difficulty Predictor
* **Endpoint**: `POST /predict/question-difficulty`
* **Request**:
  ```json
  {
    "text": "Write a function to detect a cycle in a directed graph using DFS."
  }
  ```
* **Response**:
  ```json
  {
    "difficulty": "hard",
    "confidence": 78.4,
    "model_used": "supervised_logistic_regression"
  }
  ```

### 4. Selection Probability
* **Endpoint**: `POST /predict/selection-probability`
* **Request**:
  ```json
  {
    "company_industry": "product",
    "role_type": "fulltime",
    "prep_weeks": 8,
    "difficulty_rating": 4.0,
    "num_topics_covered": 5,
    "resume_match_score": 85.0
  }
  ```
* **Response**:
  ```json
  {
    "probability": 91.2,
    "contributing_factors": [
      { "factor": "resume_match_score", "importance": 70.2 },
      { "factor": "prep_weeks", "importance": 11.1 }
    ],
    "model_used": "xgboost_selection_model"
  }
  ```
