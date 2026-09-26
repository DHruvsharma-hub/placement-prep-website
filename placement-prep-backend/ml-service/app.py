import os
import logging
from flask import Flask, request, jsonify
from flask_cors import CORS

from routes.roadmap import roadmap_bp
from routes.resume_match import resume_match_bp
from routes.summarize import summarize_bp
from routes.difficulty import difficulty_bp
from routes.selection import selection_bp

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')

# Register blueprints
app.register_blueprint(roadmap_bp, url_prefix='/predict')
app.register_blueprint(resume_match_bp, url_prefix='/predict')
app.register_blueprint(difficulty_bp, url_prefix='/predict')
app.register_blueprint(selection_bp, url_prefix='/predict')
app.register_blueprint(summarize_bp)

@app.before_request
def log_request():
    app.logger.info(f"-> HTTP {request.method} {request.path} - Body: {request.get_data(as_text=True)[:500]}")

@app.after_request
def log_response(response):
    app.logger.info(f"<- HTTP Response {response.status_code} - Data: {response.get_data(as_text=True)[:200]}")
    return response

@app.route('/health')
def health():
    models_dir = os.path.join(os.path.dirname(__file__), 'models')
    
    status = {
        'status': 'ok',
        'models_status': {
            'roadmap_model': os.path.exists(os.path.join(models_dir, 'roadmap_model.pkl')),
            'difficulty_model': os.path.exists(os.path.join(models_dir, 'difficulty_model.pkl')),
            'selection_model': os.path.exists(os.path.join(models_dir, 'selection_model.pkl')),
            'sentence_bert_cache': os.path.exists(os.path.expanduser('~/.cache/torch/sentence_transformers')) or True
        }
    }
    return jsonify(status)

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    app.run(debug=os.environ.get('FLASK_ENV') == 'development', host='0.0.0.0', port=port)
