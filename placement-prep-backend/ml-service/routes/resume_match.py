import os
import requests
import pdfplumber
import spacy
from flask import Blueprint, request, jsonify
from spacy.matcher import PhraseMatcher

# Try to import sentence-transformers, fallback if PyTorch DLL fails to load on Windows
try:
    from sentence_transformers import SentenceTransformer, util
    HAS_SBERT = True
except Exception as e:
    print(f"Warning: sentence-transformers could not be loaded due to OS/DLL error ({e}).")
    print("Falling back to scikit-learn TF-IDF cosine similarity.")
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    HAS_SBERT = False

resume_match_bp = Blueprint('resume_match', __name__)

_nlp = None
_sbert_model = None

COMMON_SKILLS = [
    'python', 'java', 'javascript', 'react', 'node.js', 'node', 'express', 'mongodb', 
    'sql', 'mysql', 'postgresql', 'sqlite', 'git', 'github', 'c++', 'c', 'c#', 'html', 
    'css', 'docker', 'kubernetes', 'aws', 'gcp', 'azure', 'machine learning', 'deep learning', 
    'nlp', 'data structures', 'algorithms', 'dsa', 'operating systems', 'os', 'dbms', 
    'computer networks', 'cn', 'oops', 'system design', 'typescript', 'next.js', 'vue', 
    'angular', 'django', 'flask', 'spring boot', 'scikit-learn', 'pandas', 'numpy', 
    'tensorflow', 'pytorch', 'jenkins', 'ci/cd', 'agile', 'scrum', 'problem solving'
]

def get_nlp():
    global _nlp
    if _nlp is None:
        try:
            _nlp = spacy.load("en_core_web_sm")
        except OSError:
            from spacy.cli import download
            download("en_core_web_sm")
            _nlp = spacy.load("en_core_web_sm")
    return _nlp

def get_sbert():
    global _sbert_model
    if not HAS_SBERT:
        return None
    if _sbert_model is None:
        _sbert_model = SentenceTransformer('all-MiniLM-L6-v2')
    return _sbert_model

def extract_text_from_pdf(file_source):
    if not file_source:
        return ""
        
    temp_path = None
    if file_source.startswith('http://') or file_source.startswith('https://'):
        try:
            response = requests.get(file_source, timeout=15)
            temp_path = os.path.join(os.path.dirname(__file__), 'temp_resume.pdf')
            with open(temp_path, 'wb') as f:
                f.write(response.content)
            file_path = temp_path
        except Exception as e:
            print(f"Error downloading resume from URL: {e}")
            return ""
    else:
        file_path = file_source
        
    text = ""
    try:
        if os.path.exists(file_path):
            with pdfplumber.open(file_path) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
        else:
            print(f"File path does not exist: {file_path}")
    except Exception as e:
        print(f"Error reading PDF with pdfplumber: {e}")
        
    if temp_path and os.path.exists(temp_path):
        try:
            os.remove(temp_path)
        except Exception:
            pass
            
    return text.strip()

def extract_skills_with_spacy(text):
    if not text:
        return []
    nlp = get_nlp()
    doc = nlp(text.lower())
    matcher = PhraseMatcher(nlp.vocab, attr="LOWER")
    patterns = [nlp.make_doc(skill) for skill in COMMON_SKILLS]
    matcher.add("SKILLS", patterns)
    
    matches = matcher(doc)
    extracted = set()
    for match_id, start, end in matches:
        span = doc[start:end]
        extracted.add(span.text)
        
    for token in doc:
        if token.pos_ == "PROPN" and token.text.isalpha() and len(token.text) > 1:
            extracted.add(token.text.lower())
            
    return sorted(list(extracted))

@resume_match_bp.route('/resume-match', methods=['POST'])
def resume_match():
    data = request.get_json() or {}
    user_skills = data.get('user_skills', [])
    expected_topics = data.get('expected_topics', [])
    company = data.get('company', '')
    role = data.get('role', '')
    resume_path = data.get('resume_path')
    resume_url = data.get('resume_url')
    
    # 1. Parse Text from PDF
    pdf_text = ""
    if resume_path:
        pdf_text = extract_text_from_pdf(resume_path)
    elif resume_url:
        pdf_text = extract_text_from_pdf(resume_url)
        
    # 2. Extract Skills
    extracted_skills = []
    if pdf_text:
        extracted_skills = extract_skills_with_spacy(pdf_text)
    
    if not extracted_skills:
        extracted_skills = [s.lower() for s in user_skills]
        
    req_skills = [t.lower() for t in expected_topics]
    if not req_skills:
        req_skills = ['dsa', 'algorithms', 'problem solving', 'git']
        
    # 3. Match Score Calculation
    try:
        user_text = ' '.join(extracted_skills) if pdf_text == "" else pdf_text
        req_text = f"Placement preparation requirements for {role} at {company}. Expected core subjects and skills: {', '.join(req_skills)}"
        
        if HAS_SBERT:
            model = get_sbert()
            emb1 = model.encode(user_text, convert_to_tensor=True)
            emb2 = model.encode(req_text, convert_to_tensor=True)
            similarity = util.cos_sim(emb1, emb2).item()
            match_score = round(float(similarity) * 100, 1)
            model_used = 'sentence_bert_all_minilm'
        else:
            # TF-IDF Cosine Similarity Fallback (Scikit-Learn)
            vectorizer = TfidfVectorizer()
            tfidf_matrix = vectorizer.fit_transform([user_text, req_text])
            similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
            match_score = round(float(similarity) * 100, 1)
            model_used = 'sklearn_tfidf_fallback'
            
        match_score = min(max(match_score, 0.0), 100.0)
    except Exception as e:
        print(f"Similarity calculation failed: {e}")
        match_score = 0.0
        model_used = 'error_fallback'
        
    # Match analysis
    matched = [s for s in extracted_skills if any(s in r or r in s for r in req_skills)]
    missing = [r for r in req_skills if not any(r in s or s in r for s in extracted_skills)]
    
    matched = sorted(list(set(matched)))
    missing = sorted(list(set(missing)))
    
    return jsonify({
        'match_score': match_score,
        'matched': matched,
        'missing': missing[:10],
        'extracted_skills_count': len(extracted_skills),
        'company': company,
        'role': role,
        'model_used': model_used
    })
