import os
import json
import random
import pymongo
from bson import ObjectId

# Load environment variables manually
def load_env(env_path):
    if os.path.exists(env_path):
        with open(env_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    parts = line.split('=', 1)
                    k = parts[0].strip()
                    v = parts[1].strip()
                    # Strip quotes if any
                    if (v.startswith('"') and v.endswith('"')) or (v.startswith("'") and v.endswith("'")):
                        v = v[1:-1]
                    os.environ[k] = v

# Load environment variables
env_file_path = os.path.join(os.path.dirname(__file__), '../../.env')
load_env(env_file_path)

# MongoDB Connection
mongo_uri = os.environ.get('MONGODB_URI', 'mongodb://localhost:27017/placement_prep')
client = pymongo.MongoClient(mongo_uri)
db = client.get_default_database() if 'localhost' not in mongo_uri else client['placement_prep']

companies_col = db['companies']
experiences_col = db['experiences']
questions_col = db['questions']

# Target folders
data_dir = os.path.join(os.path.dirname(__file__), '../data')
os.makedirs(data_dir, exist_ok=True)

def get_real_companies():
    companies = list(companies_col.find({}))
    company_map = {}
    for c in companies:
        company_map[str(c['_id'])] = {
            'name': c['name'],
            'industry': c.get('industry', 'product'),
            'difficulty': c.get('difficulty', 'medium')
        }
    return company_map

def export_data():
    company_map = get_real_companies()
    
    # 1. Fetch Real Questions
    real_questions = list(questions_col.find({}))
    exported_questions = []
    for q in real_questions:
        q_cos = []
        for c_id in q.get('companies', []):
            if str(c_id) in company_map:
                q_cos.append(company_map[str(c_id)]['name'])
        
        exported_questions.append({
            'id': str(q['_id']),
            'text': q.get('text', ''),
            'topic': q.get('topic', 'other'),
            'difficulty': q.get('difficulty', 'medium'),
            'companies': q_cos,
            'frequency': q.get('frequency', 1),
            'tags': q.get('tags', [])
        })
        
    # 2. Fetch Real Experiences
    real_experiences = list(experiences_col.find({}))
    exported_experiences = []
    for e in real_experiences:
        co_id = str(e['company'])
        co_name = company_map.get(co_id, {}).get('name', 'Unknown')
        co_ind = company_map.get(co_id, {}).get('industry', 'product')
        
        # Derive prep weeks or default to a reasonable estimate
        prep_weeks = 4
        if 'prepDescription' in e:
            text = e['prepDescription'].lower()
        else:
            text = e.get('overallPreparation', '').lower()
            
        # Try to parse prep weeks from text
        for w in range(1, 25):
            if f'{w} week' in text or f'{w} month' in text:
                prep_weeks = w if 'week' in text else w * 4
                break
        
        # Determine topics from rounds/description
        topics = []
        full_text = text
        for r in e.get('rounds', []):
            full_text += ' ' + r.get('description', '').lower()
            full_text += ' ' + ' '.join(r.get('questionsAsked', [])).lower()
        
        all_topics = ['dsa', 'os', 'dbms', 'cn', 'oops', 'system_design', 'hr', 'aptitude']
        for t in all_topics:
            if t in full_text or (t == 'system_design' and 'system design' in full_text):
                topics.append(t)
        
        if not topics:
            topics = ['dsa']
            
        exported_experiences.append({
            'id': str(e['_id']),
            'company': co_name,
            'company_industry': co_ind,
            'role': e.get('role', 'SDE'),
            'role_type': e.get('roleType', 'fulltime'),
            'year': e.get('year', 2024),
            'outcome': e.get('outcome', 'selected'),
            'prep_weeks': prep_weeks,
            'difficulty_rating': e.get('difficultyRating', 3),
            'topics_covered': topics,
            'overall_prep': e.get('overallPreparation', '')
        })
        
    print(f"Loaded {len(exported_questions)} real questions, {len(exported_experiences)} real experiences.")
    
    # 3. Augment if needed
    real_q_count = len(exported_questions)
    real_e_count = len(exported_experiences)
    
    # Generate synthetic companies if none exist
    sync_companies = [
        {'name': 'Google', 'industry': 'product', 'difficulty': 'hard'},
        {'name': 'Microsoft', 'industry': 'product', 'difficulty': 'medium'},
        {'name': 'Amazon', 'industry': 'product', 'difficulty': 'hard'},
        {'name': 'TCS', 'industry': 'service', 'difficulty': 'easy'},
        {'name': 'Infosys', 'industry': 'service', 'difficulty': 'easy'},
        {'name': 'Wipro', 'industry': 'service', 'difficulty': 'easy'},
        {'name': 'Goldman Sachs', 'industry': 'finance', 'difficulty': 'hard'},
        {'name': 'JPMorgan Chase', 'industry': 'finance', 'difficulty': 'hard'},
        {'name': 'Deloitte', 'industry': 'consulting', 'difficulty': 'medium'},
        {'name': 'Adobe', 'industry': 'product', 'difficulty': 'hard'},
        {'name': 'Flipkart', 'industry': 'product', 'difficulty': 'hard'},
    ]
    
    # Generate Synthetic Questions if count < 250
    if len(exported_questions) < 250:
        syn_q_needed = 250 - len(exported_questions)
        print(f"Generating {syn_q_needed} synthetic questions...")
        
        topics_pool = {
            'dsa': [
                "Implement a function to reverse a linked list.",
                "Find the shortest path in a weighted graph using Dijkstra.",
                "Solve the 0/1 Knapsack problem using dynamic programming.",
                "Detect a cycle in a directed graph.",
                "Implement a binary search tree insertion and deletion.",
                "Find the longest common subsequence.",
                "Check if a binary tree is height-balanced.",
                "Merge K sorted linked lists.",
                "Implement a trie data structure.",
                "Find the contiguous subarray with the largest sum (Kadane's algorithm)."
            ],
            'os': [
                "What is virtual memory and how does paging work?",
                "Explain the difference between process and thread.",
                "What is deadlock and what are the conditions for deadlock?",
                "Describe various CPU scheduling algorithms like Round Robin, FCFS.",
                "Explain semaphores and mutexes in process synchronization.",
                "What is thrashing in OS?",
                "Explain the difference between paging and segmentation."
            ],
            'dbms': [
                "Write a SQL query to find the second highest salary of an employee.",
                "Explain the ACID properties in database transactions.",
                "What is normalization? Explain 1NF, 2NF, 3NF and BCNF.",
                "Explain the difference between clustered and non-clustered index.",
                "What are joins in SQL? Explain Outer, Inner, and Self joins.",
                "Explain MongoDB indexing and when to use it.",
                "What is a database transaction deadlock and how is it resolved?"
            ],
            'cn': [
                "Explain the OSI model layer by layer.",
                "What is TCP three-way handshake?",
                "Difference between TCP and UDP.",
                "How does DNS work? Explain DNS resolution process.",
                "What is IP routing and how do subnet masks work?",
                "Explain HTTP vs HTTPS and SSL/TLS handshake.",
                "What happens when you type a URL in the browser?"
            ],
            'oops': [
                "Explain Polymorphism with examples in Java/C++.",
                "What is the difference between an abstract class and an interface?",
                "Explain encapsulation, inheritance, and abstraction.",
                "What is method overloading vs method overriding?",
                "Explain access modifiers (public, private, protected) in OOP.",
                "What is a constructor? Explain copy constructors."
            ],
            'system_design': [
                "Design a URL shortener like Bitly.",
                "Design a chat application like WhatsApp.",
                "How would you design a rate limiter?",
                "Explain load balancing and various load balancing algorithms.",
                "Design a notification system.",
                "Explain SQL vs NoSQL scaling and sharding strategies.",
                "Design a video streaming platform like YouTube."
            ],
            'hr': [
                "Tell me about yourself.",
                "Why do you want to join our company?",
                "Describe a conflict you had in a team and how you resolved it.",
                "What are your strengths and weaknesses?",
                "Where do you see yourself in 5 years?",
                "Tell me about a time you failed and what you learned."
            ],
            'aptitude': [
                "Solve: A train running at the speed of 60 km/hr crosses a pole in 9 seconds. What is the length of the train?",
                "Solve: A and B can do a work in 12 days, B and C in 15 days, C and A in 20 days. In how many days can A do it alone?",
                "Solve: Find the probability of getting a sum of 9 from two throws of a dice.",
                "Solve: A sum of money at simple interest amounts to Rs. 815 in 3 years and to Rs. 854 in 4 years. Find the sum."
            ]
        }
        
        diff_pool = ['easy', 'medium', 'hard']
        
        for i in range(syn_q_needed):
            topic = random.choice(list(topics_pool.keys()))
            text_template = random.choice(topics_pool[topic])
            difficulty = random.choice(diff_pool)
            
            # Select random company
            co = random.choice(sync_companies)
            co_name = co['name']
            
            # Modify text slightly to avoid exact duplicates
            variation = random.choice(["", " Explain details.", " Write clean code.", " What is the complexity?", " Give an example."])
            
            exported_questions.append({
                'id': f"synthetic_q_{i}",
                'text': text_template + variation,
                'topic': topic,
                'difficulty': difficulty,
                'companies': [co_name],
                'frequency': random.randint(1, 20),
                'tags': [topic, difficulty]
            })
            
    # Generate Synthetic Experiences if count < 250
    if len(exported_experiences) < 250:
        syn_e_needed = 250 - len(exported_experiences)
        print(f"Generating {syn_e_needed} synthetic experiences...")
        
        roles_pool = ['SDE', 'Data Analyst', 'Systems Engineer', 'Software Developer', 'Consultant']
        role_type_pool = ['fulltime', 'intern']
        
        for i in range(syn_e_needed):
            co = random.choice(sync_companies)
            co_name = co['name']
            co_ind = co['industry']
            co_diff = co['difficulty']
            
            role = random.choice(roles_pool)
            role_type = random.choice(role_type_pool)
            
            # Construct correlation:
            # Service company -> easy/medium, lower prep weeks, selected/rejected balanced
            # Product company -> harder, higher prep weeks needed for selected
            # More weeks of prep -> higher chance of selection
            if co_ind == 'product':
                prep_weeks = random.randint(4, 16)
                difficulty_rating = random.randint(3, 5)
                # Success probability depends on prep weeks
                prob = 0.3 if prep_weeks < 6 else (0.6 if prep_weeks < 10 else 0.85)
                outcome = 'selected' if random.random() < prob else 'rejected'
                # Topics covered
                topics = ['dsa']
                if random.random() < 0.7: topics.append('oops')
                if prep_weeks > 6 and random.random() < 0.6: topics.append('system_design')
                if prep_weeks > 8 and random.random() < 0.5: topics.append('os')
                if prep_weeks > 4 and random.random() < 0.5: topics.append('dbms')
                topics.append('hr')
            elif co_ind == 'service':
                prep_weeks = random.randint(1, 6)
                difficulty_rating = random.randint(1, 3)
                prob = 0.5 if prep_weeks < 3 else 0.85
                outcome = 'selected' if random.random() < prob else 'rejected'
                topics = ['aptitude', 'dbms']
                if random.random() < 0.6: topics.append('oops')
                if random.random() < 0.5: topics.append('cn')
                if random.random() < 0.4: topics.append('os')
                topics.append('hr')
            elif co_ind == 'finance':
                prep_weeks = random.randint(6, 12)
                difficulty_rating = random.randint(3, 5)
                prob = 0.4 if prep_weeks < 6 else 0.8
                outcome = 'selected' if random.random() < prob else 'rejected'
                topics = ['dsa', 'dbms']
                if random.random() < 0.7: topics.append('oops')
                if random.random() < 0.6: topics.append('aptitude')
                topics.append('hr')
            else: # consulting
                prep_weeks = random.randint(2, 8)
                difficulty_rating = random.randint(2, 4)
                prob = 0.4 if prep_weeks < 4 else 0.75
                outcome = 'selected' if random.random() < prob else 'rejected'
                topics = ['aptitude', 'hr']
                if random.random() < 0.5: topics.append('dbms')
                if random.random() < 0.4: topics.append('oops')
            
            # Overall prep template text
            overall_prep = f"Prepared for {prep_weeks} weeks. Covered topics like {', '.join(topics)} in depth. Found difficulty rating {difficulty_rating}."
            
            exported_experiences.append({
                'id': f"synthetic_e_{i}",
                'company': co_name,
                'company_industry': co_ind,
                'role': role,
                'role_type': role_type,
                'year': random.choice([2024, 2025, 2026]),
                'outcome': outcome,
                'prep_weeks': prep_weeks,
                'difficulty_rating': difficulty_rating,
                'topics_covered': list(set(topics)),
                'overall_prep': overall_prep
            })
            
    # Save datasets
    with open(os.path.join(data_dir, 'questions.json'), 'w') as f:
        json.dump(exported_questions, f, indent=2)
    with open(os.path.join(data_dir, 'experiences.json'), 'w') as f:
        json.dump(exported_experiences, f, indent=2)
        
    print("Export Complete!")
    print(f"Final Questions dataset: {len(exported_questions)} rows ({real_q_count} Real, {len(exported_questions)-real_q_count} Synthetic)")
    print(f"Final Experiences dataset: {len(exported_experiences)} rows ({real_e_count} Real, {len(exported_experiences)-real_e_count} Synthetic)")

if __name__ == '__main__':
    export_data()
