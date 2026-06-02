from flask import Blueprint, request, jsonify

summarize_bp = Blueprint('summarize', __name__)

@summarize_bp.route('/summarize', methods=['POST'])
def summarize():
    data = request.get_json()
    experience = data.get('experience', {})

    company = experience.get('company', 'the company')
    role = experience.get('role', 'the role')
    outcome = experience.get('outcome', 'unknown')
    rounds = experience.get('rounds', [])
    prep = experience.get('overallPreparation', '')

    round_summaries = []
    for r in rounds:
        rtype = r.get('roundType', 'round').replace('_', ' ').title()
        desc = r.get('description', '')
        questions = r.get('questionsAsked', [])
        q_str = ', '.join(questions[:3]) + ('...' if len(questions) > 3 else '')
        round_summaries.append(f"{rtype}: {desc[:80]}. Key questions: {q_str}")

    summary_parts = [
        f"Interview at {company} for {role} — outcome: {outcome.upper()}.",
    ]
    if round_summaries:
        summary_parts.append("Rounds: " + " | ".join(round_summaries[:3]))
    if prep:
        summary_parts.append(f"Prep advice: {prep[:120]}")

    summary = ' '.join(summary_parts)

    return jsonify({'summary': summary})
