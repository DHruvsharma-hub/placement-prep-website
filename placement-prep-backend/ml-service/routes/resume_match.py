from flask import Blueprint, request, jsonify
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

resume_match_bp = Blueprint('resume_match', __name__)

@resume_match_bp.route('/resume-match', methods=['POST'])
def resume_match():
    data = request.get_json()
    user_skills = data.get('user_skills', [])
    expected_topics = data.get('expected_topics', [])
    company = data.get('company', '')
    role = data.get('role', '')

    if not user_skills or not expected_topics:
        return jsonify({'match_score': 0, 'missing': expected_topics, 'matched': []})

    user_text = ' '.join(user_skills)
    expected_text = ' '.join(expected_topics)

    try:
        vectorizer = TfidfVectorizer()
        tfidf_matrix = vectorizer.fit_transform([user_text, expected_text])
        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        match_score = round(float(similarity) * 100, 1)
    except Exception:
        match_score = 0

    matched = [s for s in user_skills if any(s in t or t in s for t in expected_topics)]
    missing = [t for t in expected_topics if not any(t in s or s in t for s in user_skills)]

    return jsonify({
        'match_score': match_score,
        'matched': matched,
        'missing': missing[:10],
        'company': company,
        'role': role,
    })
