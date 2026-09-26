import os
import pickle
import numpy as np
from flask import Blueprint, request, jsonify

selection_bp = Blueprint('selection', __name__)
MODEL_PATH = os.path.join(os.path.dirname(__file__), '../models/selection_model.pkl')

def fallback_selection(prep_weeks, resume_match_score, num_topics_covered):
    score = (resume_match_score * 0.5) + (min(prep_weeks, 12) * 3) + (min(num_topics_covered, 8) * 3)
    prob = min(max(score / 100.0, 0.15), 0.95)
    factors = [
        {'factor': 'resume_match_score', 'importance': 50.0},
        {'factor': 'prep_weeks', 'importance': 30.0},
        {'factor': 'num_topics_covered', 'importance': 20.0}
    ]
    return prob, factors

@selection_bp.route('/selection-probability', methods=['POST'])
def selection_probability():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'Request body must be valid JSON'}), 400

    required_fields = ['company_industry', 'role_type', 'prep_weeks']
    missing = [f for f in required_fields if f not in data]
    if missing:
        return jsonify({'error': f'Missing required fields: {", ".join(missing)}'}), 400

    try:
        company_industry = str(data.get('company_industry', 'product'))
        role_type = str(data.get('role_type', 'fulltime'))
        prep_weeks = float(data['prep_weeks'])
        difficulty_rating = float(data.get('difficulty_rating', 3))
        num_topics_covered = float(data.get('num_topics_covered', 3))
        resume_match_score = float(data.get('resume_match_score', 70))
    except (ValueError, TypeError) as e:
        return jsonify({'error': f'Invalid numeric field: {str(e)}'}), 400

    if not (0 <= prep_weeks <= 52):
        return jsonify({'error': 'prep_weeks must be between 0 and 52'}), 400
    if not (0 <= resume_match_score <= 100):
        return jsonify({'error': 'resume_match_score must be between 0 and 100'}), 400

    
    try:
        if os.path.exists(MODEL_PATH):
            with open(MODEL_PATH, 'rb') as f:
                model_payload = pickle.load(f)
                
            clf = model_payload['model']
            ind_map = model_payload['industry_map']
            role_map = model_payload['role_type_map']
            feature_names = model_payload['feature_names']
            importances = model_payload['feature_importances']
            
            industry_enc = ind_map.get(company_industry, 5)
            role_enc = role_map.get(role_type, 0)
            
            feat = np.array([[industry_enc, role_enc, prep_weeks, difficulty_rating, num_topics_covered, resume_match_score]])
            prob = clf.predict_proba(feat)[0][1]
            probability = round(float(prob) * 100, 1)
            
            factors = []
            for name, imp in zip(feature_names, importances):
                factors.append({'factor': name, 'importance': round(imp * 100, 1)})
            factors = sorted(factors, key=lambda x: x['importance'], reverse=True)
            
            model_used = 'xgboost_selection_model'
        else:
            prob, factors = fallback_selection(prep_weeks, resume_match_score, num_topics_covered)
            probability = round(prob * 100, 1)
            model_used = 'heuristic_fallback'
            
        return jsonify({
            'probability': probability,
            'contributing_factors': factors,
            'model_used': model_used
        })
    except Exception as e:
        prob, factors = fallback_selection(prep_weeks, resume_match_score, num_topics_covered)
        return jsonify({
            'probability': round(prob * 100, 1),
            'contributing_factors': factors,
            'model_used': 'heuristic_fallback_error',
            'error_message': str(e)
        })
