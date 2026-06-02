from flask import Blueprint, request, jsonify
from models.decision_tree import predict_topics

roadmap_bp = Blueprint('roadmap', __name__)

@roadmap_bp.route('/roadmap', methods=['POST'])
def roadmap():
    data = request.get_json()
    company = data.get('company', '')
    role = data.get('role', '')
    prep_weeks = int(data.get('prep_weeks', 4))
    top_questions = data.get('top_questions', [])

    # Topic frequency from questions
    topic_freq = {}
    for q in top_questions:
        t = q.get('topic', 'other')
        topic_freq[t] = topic_freq.get(t, 0) + q.get('frequency', 1)

    sorted_topics = sorted(topic_freq.items(), key=lambda x: x[1], reverse=True)

    # Decision tree prediction
    dt_topics = predict_topics(company, role, prep_weeks)

    # Weekly schedule
    schedule = build_weekly_schedule(sorted_topics, prep_weeks)

    return jsonify({
        'predicted_topics': dt_topics,
        'frequency_topics': [{'topic': t, 'score': s} for t, s in sorted_topics],
        'weekly_schedule': schedule,
        'prep_weeks': prep_weeks,
    })


def build_weekly_schedule(sorted_topics, prep_weeks):
    schedule = []
    topics = [t for t, _ in sorted_topics]
    topics_per_week = max(1, len(topics) // prep_weeks) if prep_weeks > 0 else len(topics)

    for week in range(1, prep_weeks + 1):
        start = (week - 1) * topics_per_week
        end = start + topics_per_week
        week_topics = topics[start:end]
        schedule.append({
            'week': week,
            'focus': week_topics,
            'goal': f'Complete {len(week_topics)} topic(s): {", ".join(week_topics)}',
        })
    return schedule
