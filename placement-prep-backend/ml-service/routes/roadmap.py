import os
import pickle
import numpy as np
from flask import Blueprint, request, jsonify

roadmap_bp = Blueprint('roadmap', __name__)
MODEL_PATH = os.path.join(os.path.dirname(__file__), '../models/roadmap_model.pkl')

def get_company_industry(company_name):
    name = company_name.lower()
    if any(k in name for k in ['google', 'microsoft', 'amazon', 'flipkart', 'adobe', 'apple', 'meta']):
        return 'product'
    if any(k in name for k in ['tcs', 'infosys', 'wipro', 'accenture', 'cognizant']):
        return 'service'
    if any(k in name for k in ['goldman', 'morgan', 'jpmorgan']):
        return 'finance'
    if any(k in name for k in ['deloitte', 'pwc', 'ey', 'kpmg']):
        return 'consulting'
    return 'startup'

def fallback_roadmap(company, role, prep_weeks):
    industry = get_company_industry(company)
    if industry == 'service':
        return ['dbms', 'os', 'cn'], {'company_industry': 0.5, 'role_type': 0.2, 'prep_weeks': 0.3}
    elif prep_weeks <= 2:
        return ['dsa', 'aptitude', 'hr'], {'company_industry': 0.3, 'role_type': 0.2, 'prep_weeks': 0.5}
    else:
        return ['dsa', 'system_design', 'oops'], {'company_industry': 0.4, 'role_type': 0.2, 'prep_weeks': 0.4}

@roadmap_bp.route('/roadmap', methods=['POST'])
def roadmap():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'Request body must be valid JSON'}), 400

    company = data.get('company', '')
    if not company or not isinstance(company, str):
        return jsonify({'error': 'company (string) is required'}), 400

    role = data.get('role', 'fulltime')

    try:
        prep_weeks = int(data.get('prep_weeks', 4))
    except (ValueError, TypeError):
        return jsonify({'error': 'prep_weeks must be an integer'}), 400

    if not (1 <= prep_weeks <= 52):
        return jsonify({'error': 'prep_weeks must be between 1 and 52'}), 400

    top_questions = data.get('top_questions', [])

    
    # Topic frequency from questions (frequency-based logic)
    topic_freq = {}
    for q in top_questions:
        t = q.get('topic', 'other')
        topic_freq[t] = topic_freq.get(t, 0) + q.get('frequency', 1)
    sorted_topics = sorted(topic_freq.items(), key=lambda x: x[1], reverse=True)
    
    try:
        if os.path.exists(MODEL_PATH):
            with open(MODEL_PATH, 'rb') as f:
                model_payload = pickle.load(f)
                
            clf = model_payload['model']
            ind_map = model_payload['industry_map']
            role_map = model_payload['role_type_map']
            topics = model_payload['topics']
            feat_names = model_payload['feature_names']
            importances = model_payload['feature_importances']
            
            industry = get_company_industry(company)
            industry_enc = ind_map.get(industry, 5)
            role_enc = role_map.get(role.lower(), 0)
            
            feat = np.array([[industry_enc, role_enc, float(prep_weeks)]])
            preds = clf.predict(feat)[0]
            
            dt_topics = [topics[i] for i in range(len(topics)) if preds[i] == 1]
            if not dt_topics:
                # If no topic is predicted, fallback to top topics or default
                dt_topics = [t for t, _ in sorted_topics[:3]] if sorted_topics else ['dsa', 'oops', 'system_design']
                
            explanation = {}
            for name, imp in zip(feat_names, importances):
                explanation[name] = round(imp, 4)
                
            model_used = 'xgboost_multioutput_model'
        else:
            dt_topics, explanation = fallback_roadmap(company, role, prep_weeks)
            model_used = 'heuristic_fallback'
            
    except Exception as e:
        dt_topics, explanation = fallback_roadmap(company, role, prep_weeks)
        model_used = f'heuristic_fallback_error: {str(e)}'
        
    # Weekly schedule builder
    schedule = build_weekly_schedule(sorted_topics, dt_topics, prep_weeks)
    
    return jsonify({
        'predicted_topics': dt_topics,
        'frequency_topics': [{'topic': t, 'score': s} for t, s in sorted_topics],
        'weekly_schedule': schedule,
        'prep_weeks': prep_weeks,
        'feature_importance_explanation': explanation,
        'model_used': model_used
    })

def build_weekly_schedule(sorted_topics, dt_topics, prep_weeks):
    schedule = []
    
    # Merge sorted_topics and predicted_topics
    combined_topics = list(dt_topics)
    for t, _ in sorted_topics:
        if t not in combined_topics and t != 'other':
            combined_topics.append(t)
            
    if not combined_topics:
        combined_topics = ['dsa', 'oops', 'dbms', 'os', 'cn', 'system_design', 'hr', 'aptitude']
        
    topics_per_week = max(1, len(combined_topics) // prep_weeks) if prep_weeks > 0 else len(combined_topics)
    
    for week in range(1, prep_weeks + 1):
        start = (week - 1) * topics_per_week
        end = start + topics_per_week
        # If it's the last week, consume remaining topics
        if week == prep_weeks:
            week_topics = combined_topics[start:]
        else:
            week_topics = combined_topics[start:end]
            
        if not week_topics:
            week_topics = [combined_topics[-1]] if combined_topics else ['dsa']
            
        schedule.append({
            'week': week,
            'focus': week_topics,
            'goal': f'Complete {len(week_topics)} topic(s): {", ".join(week_topics)}',
        })
    return schedule
