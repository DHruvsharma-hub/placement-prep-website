"""
End-to-end ML integration test.
Tests all 4 ML endpoints at both the Flask sidecar (port 5001) 
and the Node.js Express backend (port 5000).
"""
import requests
import json
import sys

FLASK_URL = "http://127.0.0.1:5001"
NODE_URL = "http://127.0.0.1:5000"

PASS = "[PASS]"
FAIL = "[FAIL]"
WARN = "[WARN]"

results = []

def test(name, fn):
    try:
        ok, detail = fn()
        status = PASS if ok else FAIL
        results.append((name, ok))
        print(f"  {status}  {name}  —  {detail}")
    except Exception as e:
        results.append((name, False))
        print(f"  {FAIL}  {name}  —  Exception: {e}")


# ============================================================
#  LAYER 1: FLASK SIDECAR (PORT 5001)
# ============================================================
print("\n" + "="*65)
print("  LAYER 1: Flask ML Sidecar (port 5001)")
print("="*65)

def test_flask_health():
    r = requests.get(f"{FLASK_URL}/health", timeout=5)
    data = r.json()
    all_ok = all(data.get('models_status', {}).values())
    return r.status_code == 200 and all_ok, f"Status={data['status']}, Models={data.get('models_status')}"

test("Flask /health", test_flask_health)


def test_flask_difficulty():
    r = requests.post(f"{FLASK_URL}/predict/question-difficulty", 
                      json={"text": "Implement Dijkstra's shortest path algorithm for a weighted graph."}, timeout=5)
    d = r.json()
    ok = r.status_code == 200 and d.get('difficulty') in ['easy','medium','hard'] and 'confidence' in d
    return ok, f"difficulty={d.get('difficulty')}, confidence={d.get('confidence')}%, model={d.get('model_used')}"

test("Flask /predict/question-difficulty", test_flask_difficulty)


def test_flask_difficulty_easy():
    r = requests.post(f"{FLASK_URL}/predict/question-difficulty", 
                      json={"text": "What is an array? Give a simple example."}, timeout=5)
    d = r.json()
    ok = r.status_code == 200 and d.get('difficulty') == 'easy'
    return ok, f"difficulty={d.get('difficulty')}, confidence={d.get('confidence')}%"

test("Flask /predict/question-difficulty (easy sanity)", test_flask_difficulty_easy)


def test_flask_difficulty_validation():
    r = requests.post(f"{FLASK_URL}/predict/question-difficulty", json={"text": ""}, timeout=5)
    ok = r.status_code == 400
    return ok, f"status_code={r.status_code} (expected 400 for empty text)"

test("Flask /predict/question-difficulty (400 validation)", test_flask_difficulty_validation)


def test_flask_selection():
    r = requests.post(f"{FLASK_URL}/predict/selection-probability", json={
        "company_industry": "product", "role_type": "fulltime",
        "prep_weeks": 10, "difficulty_rating": 4.0,
        "num_topics_covered": 6, "resume_match_score": 80.0
    }, timeout=5)
    d = r.json()
    ok = r.status_code == 200 and 0 <= d.get('probability', -1) <= 100 and len(d.get('contributing_factors', [])) > 0
    return ok, f"probability={d.get('probability')}%, factors={len(d.get('contributing_factors',[]))} items, model={d.get('model_used')}"

test("Flask /predict/selection-probability", test_flask_selection)


def test_flask_selection_validation():
    r = requests.post(f"{FLASK_URL}/predict/selection-probability", json={}, timeout=5)
    ok = r.status_code == 400
    return ok, f"status_code={r.status_code} (expected 400 for missing fields)"

test("Flask /predict/selection-probability (400 validation)", test_flask_selection_validation)


def test_flask_roadmap():
    r = requests.post(f"{FLASK_URL}/predict/roadmap", json={
        "company": "Google", "role": "fulltime", "prep_weeks": 8
    }, timeout=5)
    d = r.json()
    topics = d.get('predicted_topics', [])
    ok = r.status_code == 200 and len(topics) > 0 and 'dsa' in topics
    return ok, f"topics={topics}, model={d.get('model_used')}"

test("Flask /predict/roadmap", test_flask_roadmap)


def test_flask_roadmap_service():
    r = requests.post(f"{FLASK_URL}/predict/roadmap", json={
        "company": "TCS", "role": "intern", "prep_weeks": 3
    }, timeout=5)
    d = r.json()
    topics = d.get('predicted_topics', [])
    ok = r.status_code == 200 and len(topics) > 0
    has_aptitude = 'aptitude' in topics
    return ok, f"topics={topics} (aptitude present={has_aptitude})"

test("Flask /predict/roadmap (service company sanity)", test_flask_roadmap_service)


def test_flask_roadmap_validation():
    r = requests.post(f"{FLASK_URL}/predict/roadmap", json={"role": "fulltime"}, timeout=5)
    ok = r.status_code == 400
    return ok, f"status_code={r.status_code} (expected 400 for missing company)"

test("Flask /predict/roadmap (400 validation)", test_flask_roadmap_validation)


def test_flask_resume_match():
    r = requests.post(f"{FLASK_URL}/predict/resume-match", json={
        "user_skills": ["python", "react", "sql", "node.js"],
        "company": "Google", "role": "SDE",
        "expected_topics": ["algorithms", "data structures", "python", "java", "react", "sql"]
    }, timeout=10)
    d = r.json()
    ok = r.status_code == 200 and 'match_score' in d
    return ok, f"match_score={d.get('match_score')}%, matched={d.get('matched')}, model={d.get('model_used')}"

test("Flask /predict/resume-match", test_flask_resume_match)


# ============================================================
#  LAYER 2: NODE.JS EXPRESS BACKEND (PORT 5000)
# ============================================================
print("\n" + "="*65)
print("  LAYER 2: Node.js Express Backend (port 5000)")
print("="*65)

def test_node_health():
    try:
        r = requests.get(f"{NODE_URL}/api/health", timeout=5)
        ok = r.status_code == 200
        return ok, f"status_code={r.status_code}"
    except:
        # Try without /api prefix
        try:
            r = requests.get(f"{NODE_URL}/health", timeout=5)
            return r.status_code == 200, f"status_code={r.status_code}"
        except Exception as e:
            return False, f"Node backend unreachable: {e}"

test("Node.js backend reachable", test_node_health)


def test_node_difficulty_no_auth():
    """Test that the endpoint exists and returns 401 (requires auth)"""
    r = requests.post(f"{NODE_URL}/api/ai/question-difficulty", 
                      json={"text": "What is a linked list?"}, timeout=5)
    ok = r.status_code == 401  # Should require authentication
    return ok, f"status_code={r.status_code} (401=protected endpoint exists)"

test("Node POST /api/ai/question-difficulty (auth gate)", test_node_difficulty_no_auth)


def test_node_selection_no_auth():
    r = requests.post(f"{NODE_URL}/api/ai/selection-probability",
                      json={"companyId": "test"}, timeout=5)
    ok = r.status_code == 401
    return ok, f"status_code={r.status_code} (401=protected endpoint exists)"

test("Node POST /api/ai/selection-probability (auth gate)", test_node_selection_no_auth)


def test_node_roadmap_no_auth():
    r = requests.post(f"{NODE_URL}/api/ai/roadmap",
                      json={"companyId": "test"}, timeout=5)
    ok = r.status_code == 401
    return ok, f"status_code={r.status_code} (401=protected endpoint exists)"

test("Node POST /api/ai/roadmap (auth gate)", test_node_roadmap_no_auth)


def test_node_resume_no_auth():
    r = requests.post(f"{NODE_URL}/api/ai/resume-match",
                      json={"skills": "python,react"}, timeout=5)
    ok = r.status_code == 401
    return ok, f"status_code={r.status_code} (401=protected endpoint exists)"

test("Node POST /api/ai/resume-match (auth gate)", test_node_resume_no_auth)


def test_node_recommendations_public():
    """Recommendations endpoint is public (no auth)"""
    r = requests.get(f"{NODE_URL}/api/ai/recommendations", timeout=5)
    ok = r.status_code == 200
    return ok, f"status_code={r.status_code}, questions returned"

test("Node GET /api/ai/recommendations (public)", test_node_recommendations_public)


# ============================================================
#  SUMMARY
# ============================================================
print("\n" + "="*65)
print("  SUMMARY")
print("="*65)

passed = sum(1 for _, ok in results if ok)
failed = sum(1 for _, ok in results if not ok)
total = len(results)

print(f"\n  Total Tests: {total}")
print(f"  Passed:      {passed}")
print(f"  Failed:      {failed}")

if failed == 0:
    print(f"\n  {PASS}  ALL TESTS PASSED — ML pipeline is fully operational!")
else:
    print(f"\n  {FAIL}  {failed} test(s) failed — check output above.")
    for name, ok in results:
        if not ok:
            print(f"     -> FAILED: {name}")

sys.exit(0 if failed == 0 else 1)
