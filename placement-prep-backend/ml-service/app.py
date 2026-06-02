from flask import Flask, request, jsonify
from flask_cors import CORS
import os

from routes.roadmap import roadmap_bp
from routes.resume_match import resume_match_bp
from routes.summarize import summarize_bp

app = Flask(__name__)
CORS(app)

app.register_blueprint(roadmap_bp, url_prefix='/predict')
app.register_blueprint(resume_match_bp, url_prefix='/predict')
app.register_blueprint(summarize_bp)

@app.route('/health')
def health():
    return jsonify({'status': 'ok'})

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    app.run(debug=os.environ.get('FLASK_ENV') == 'development', host='0.0.0.0', port=port)
