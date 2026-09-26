import os
import pickle
import numpy as np
from flask import Blueprint, request, jsonify

difficulty_bp = Blueprint('difficulty', __name__)
MODEL_PATH = os.path.join(os.path.dirname(__file__), '../models/difficulty_model.pkl')

def fallback_difficulty(text):
    text_lower = text.lower()
    if any(k in text_lower for k in ['design', 'dynamic programming', 'dijkstra', 'shortest path', 'optimize', 'cache', 'concurrency', 'b-tree', 'trie', 'segment tree']):
        return 'hard', 0.65
    if any(k in text_lower for k in ['what is', 'explain', 'difference between', 'simple', 'define', 'basic']):
        return 'easy', 0.70
    return 'medium', 0.55

@difficulty_bp.route('/question-difficulty', methods=['POST'])
def question_difficulty():
    data = request.get_json() or {}
    text = data.get('text', '')
    
    if not text:
        return jsonify({'error': 'Question text is required'}), 400
        
    try:
        if os.path.exists(MODEL_PATH):
            with open(MODEL_PATH, 'rb') as f:
                model = pickle.load(f)
            
            probs = model.predict_proba([text])[0]
            classes = model.classes_
            max_idx = np.argmax(probs)
            
            difficulty = str(classes[max_idx])
            confidence = round(float(probs[max_idx]) * 100, 1)
        else:
            difficulty, conf = fallback_difficulty(text)
            confidence = round(conf * 100, 1)
            
        return jsonify({
            'difficulty': difficulty,
            'confidence': confidence,
            'model_used': 'supervised_logistic_regression' if os.path.exists(MODEL_PATH) else 'heuristic_fallback'
        })
    except Exception as e:
        difficulty, conf = fallback_difficulty(text)
        return jsonify({
            'difficulty': difficulty,
            'confidence': round(conf * 100, 1),
            'model_used': 'heuristic_fallback_error',
            'error_message': str(e)
        })
