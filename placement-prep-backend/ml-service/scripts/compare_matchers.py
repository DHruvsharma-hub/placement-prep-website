import os
import sys

# Sample Resumes
resumes = [
    {
        'name': 'Web Developer Resume',
        'skills': ['React', 'Node.js', 'Express', 'MongoDB', 'JavaScript', 'Git', 'CSS', 'HTML'],
        'text': "John Doe, Software Engineer. Skills: React, Node.js, Express, MongoDB, JavaScript, Git, CSS, HTML. Experienced in building responsive web applications and backend REST APIs using Node and Express."
    },
    {
        'name': 'Data Scientist Resume',
        'skills': ['Python', 'SQL', 'Machine Learning', 'scikit-learn', 'Pandas', 'NumPy', 'Statistics', 'Git', 'PyTorch'],
        'text': "Jane Smith, Data Scientist. Skills: Python, SQL, Machine Learning, scikit-learn, Pandas, NumPy, Statistics, Git, PyTorch. Experienced in training decision trees, regression models, and deep neural networks."
    },
    {
        'name': 'Non-Technical Resume',
        'skills': ['Communication', 'Customer Service', 'Retail', 'MS Office'],
        'text': "Bob Johnson. Experienced customer service associate with a history of working in the retail industry. Strong communication skills, team management, and proficiency in MS Office Word and Excel."
    }
]

# Target Profiles
profiles = [
    {
        'role': 'SDE (Software Development Engineer)',
        'expected_topics': ['algorithms', 'data structures', 'javascript', 'python', 'java', 'react', 'node.js', 'sql', 'git', 'problem solving'],
        'text': "Placement preparation requirements for SDE. Expected core subjects and skills: algorithms, data structures, javascript, python, java, react, node.js, sql, git, problem solving"
    },
    {
        'role': 'Data Scientist',
        'expected_topics': ['python', 'sql', 'machine learning', 'data analysis', 'pandas', 'numpy', 'statistics', 'git'],
        'text': "Placement preparation requirements for Data Scientist. Expected core subjects and skills: python, sql, machine learning, data analysis, pandas, numpy, statistics, git"
    }
]

def old_tfidf_match(user_skills, expected_topics):
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    user_text = ' '.join(user_skills)
    expected_text = ' '.join(expected_topics)
    try:
        vectorizer = TfidfVectorizer()
        tfidf_matrix = vectorizer.fit_transform([user_text, expected_text])
        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        return round(float(similarity) * 100, 1)
    except Exception:
        return 0.0

def new_tfidf_text_match(user_text, req_text):
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    try:
        vectorizer = TfidfVectorizer()
        tfidf_matrix = vectorizer.fit_transform([user_text, req_text])
        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        return round(float(similarity) * 100, 1)
    except Exception:
        return 0.0

def main():
    print("Attempting to load Sentence-BERT model (all-MiniLM-L6-v2)...")
    try:
        from sentence_transformers import SentenceTransformer, util
        model = SentenceTransformer('all-MiniLM-L6-v2')
        HAS_SBERT = True
        print("[+] Sentence-BERT model loaded successfully!")
    except Exception as e:
        print(f"[-] sentence-transformers loading failed ({e}).")
        print("[*] Running TF-IDF Text Match as the fallback algorithm.")
        HAS_SBERT = False

    print("\n==================================================================")
    print("                    TF-IDF vs Semantic Matcher Comparison          ")
    print("==================================================================\n")

    for p in profiles:
        print(f"Target Role: {p['role']}")
        print(f"Expected Topics: {', '.join(p['expected_topics'])}")
        print("-" * 66)
        
        for r in resumes:
            # 1. Old TF-IDF Match (Word Overlap only)
            old_score = old_tfidf_match(r['skills'], p['expected_topics'])
            
            # 2. New Matcher Score
            if HAS_SBERT:
                emb1 = model.encode(r['text'], convert_to_tensor=True)
                emb2 = model.encode(p['text'], convert_to_tensor=True)
                new_score = round(float(util.cos_sim(emb1, emb2).item()) * 100, 1)
                match_type = "Sentence-BERT Score"
            else:
                new_score = new_tfidf_text_match(r['text'], p['text'])
                match_type = "Fallback TF-IDF Text Score"
            
            print(f"Resume: {r['name']:<25}")
            print(f"  -> Old TF-IDF Score:             {old_score}%")
            print(f"  -> New {match_type}: {new_score}%")
            print()
        print("=" * 66 + "\n")

if __name__ == '__main__':
    main()
