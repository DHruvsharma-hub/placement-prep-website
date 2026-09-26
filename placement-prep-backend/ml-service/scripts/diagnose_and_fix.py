"""
diagnose_and_fix.py — Complete diagnostic, fix, retrain, and re-evaluate pipeline.

Issue 1: Question Difficulty — diagnose labels, exclude HR, use class_weight='balanced', expand dataset
Issue 2: Selection Probability — add realistic noise to synthetic labels, retrain
Issue 3: Roadmap Generator — check oops distribution, tune hyperparams, report Hamming loss
Issue 4: Professionalization — model_metadata.json for each model
"""
import os
import json
import random
import pickle
import numpy as np
import pandas as pd
from datetime import datetime
from collections import Counter
from sklearn.model_selection import train_test_split, KFold, cross_val_score, GridSearchCV
from sklearn.multioutput import MultiOutputClassifier
from xgboost import XGBClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    classification_report, accuracy_score, roc_auc_score,
    precision_score, recall_score, f1_score, confusion_matrix,
    hamming_loss
)
import sklearn, xgboost

current_dir = os.path.dirname(__file__)
data_dir = os.path.join(current_dir, '../data')
models_dir = os.path.join(current_dir, '../models')
exp_data_path = os.path.join(data_dir, 'experiences.json')
q_data_path = os.path.join(data_dir, 'questions.json')

INDUSTRY_MAP = {'product': 0, 'service': 1, 'startup': 2, 'finance': 3, 'consulting': 4, 'other': 5}
ROLE_TYPE_MAP = {'fulltime': 0, 'intern': 1}
TOPICS = ['dsa', 'os', 'dbms', 'cn', 'oops', 'system_design', 'hr', 'aptitude']

# ============================================================
#  ISSUE 1: QUESTION DIFFICULTY PREDICTOR
# ============================================================
def diagnose_and_fix_difficulty():
    print("\n" + "="*70)
    print("  ISSUE 1: QUESTION DIFFICULTY PREDICTOR — DIAGNOSIS & FIX")
    print("="*70)

    with open(q_data_path, 'r') as f:
        data = json.load(f)
    df = pd.DataFrame(data)

    # Step 1: Label distribution
    print("\n--- Step 1: Label Distribution ---")
    print(df['difficulty'].value_counts())

    # Step 2: Print 10 random examples per class
    print("\n--- Step 2: Sample Questions per Class ---")
    for cls in ['easy', 'medium', 'hard']:
        subset = df[df['difficulty'] == cls]
        sample = subset.sample(min(10, len(subset)), random_state=42)
        print(f"\n  [{cls.upper()}] ({len(subset)} total):")
        for _, row in sample.iterrows():
            print(f"    - [{row['topic']}] {row['text'][:80]}")

    # Step 3: Check HR question count
    hr_count = len(df[df['topic'] == 'hr'])
    print(f"\n--- Step 3: HR/Behavioral Questions in Dataset ---")
    print(f"HR topic questions: {hr_count} out of {len(df)} total")
    print("Diagnosis: HR questions like 'Tell me about yourself' do not have meaningful")
    print("easy/medium/hard distinctions. Removing them from difficulty classification.")

    # Filter out HR questions
    df_tech = df[df['topic'] != 'hr'].copy()
    print(f"After removing HR: {len(df_tech)} rows remain")

    # Step 4a: Check if difficulty labels correlate with actual content
    # The root cause: synthetic data assigns difficulty = random.choice(['easy','medium','hard'])
    # completely independently of the question text. The labels are RANDOM noise.
    print("\n--- Step 4: Root Cause Analysis ---")
    print("CRITICAL FINDING: In export_training_data.py line 226, synthetic question")
    print("difficulty is assigned via `random.choice(['easy','medium','hard'])` with NO")
    print("relationship to the actual question content. The labels are pure random noise.")
    print("The classifier can never learn meaningful patterns from random labels.")
    print("")
    print("FIX: Re-generate questions with rule-based difficulty labels that correlate")
    print("with actual question complexity signals (topic, keyword patterns).")

    # Step 4b: Re-generate the dataset with meaningful difficulty labels
    print("\n--- Step 4b: Regenerating Question Dataset with Meaningful Labels ---")
    df_fixed = regenerate_questions_dataset()
    print(f"New dataset size: {len(df_fixed)} rows")
    print(f"New label distribution:\n{df_fixed['difficulty'].value_counts()}")

    # Step 5: Train improved model
    print("\n--- Step 5: Training Improved Model ---")
    # Filter out HR
    df_train = df_fixed[df_fixed['topic'] != 'hr'].copy()
    X = df_train['text'].values
    y = df_train['difficulty'].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    print(f"Split: {len(X_train)} train / {len(X_test)} test (HR excluded)")

    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(max_features=3000, stop_words='english',
                                  ngram_range=(1, 2), min_df=2, sublinear_tf=True)),
        ('clf', LogisticRegression(max_iter=2000, C=0.5, class_weight='balanced',
                                   random_state=42, solver='lbfgs', multi_class='multinomial'))
    ])
    pipeline.fit(X_train, y_train)

    y_train_pred = pipeline.predict(X_train)
    y_test_pred = pipeline.predict(X_test)

    train_acc = accuracy_score(y_train, y_train_pred)
    test_acc = accuracy_score(y_test, y_test_pred)

    print(f"\nOverfitting Check:")
    print(f"  -> Train Accuracy: {train_acc:.4f}")
    print(f"  -> Test Accuracy:  {test_acc:.4f}")

    print(f"\nClassification Report (Test Set):")
    print(classification_report(y_test, y_test_pred))

    labels = sorted(list(set(y)))
    cm = confusion_matrix(y_test, y_test_pred, labels=labels)
    print("Confusion Matrix:")
    print(f"Labels: {labels}")
    print(cm)

    # 5-fold CV
    scores = cross_val_score(pipeline, X, y, cv=5, scoring='accuracy')
    print(f"\n5-Fold Cross Validation Accuracy:")
    print(f"  -> Fold Scores: {[round(s, 4) for s in scores]}")
    print(f"  -> Mean Score:  {np.mean(scores):.4f}")
    print(f"  -> Std Dev:     {np.std(scores):.4f}")

    # Sanity checks
    print("\n--- Sanity Check Predictions ---")
    test_inputs = [
        "Implement a Trie data structure with insert, search, and startsWith methods.",
        "Explain the difference between a process and a thread in operating systems.",
        "Design a distributed URL shortener that handles 10 billion requests per day with caching and sharding.",
        "What is an array? Give an example.",
        "Implement Dijkstra's shortest path algorithm for a weighted directed graph with negative edge detection."
    ]
    for text in test_inputs:
        probs = pipeline.predict_proba([text])[0]
        classes = pipeline.classes_
        max_idx = np.argmax(probs)
        print(f'  "{text[:55]}..." -> {classes[max_idx]} ({probs[max_idx]*100:.1f}%)')

    # Save model
    model_path = os.path.join(models_dir, 'difficulty_model.pkl')
    with open(model_path, 'wb') as f:
        pickle.dump(pipeline, f)
    print(f"\nSaved updated model to {model_path}")

    # Save metadata
    save_model_metadata('difficulty_model', {
        'training_date': datetime.now().isoformat(),
        'dataset_size': len(df_fixed),
        'dataset_used_for_training': len(df_train),
        'real_rows': 3,
        'synthetic_rows': len(df_fixed) - 3,
        'hr_excluded': True,
        'train_accuracy': round(train_acc, 4),
        'test_accuracy': round(test_acc, 4),
        'cv_mean_accuracy': round(float(np.mean(scores)), 4),
        'cv_std': round(float(np.std(scores)), 4),
        'sklearn_version': sklearn.__version__,
        'algorithm': 'TF-IDF + LogisticRegression (class_weight=balanced)',
        'fix_applied': 'Replaced random difficulty labels with rule-based labels correlated to question complexity'
    })

    return test_acc, float(np.mean(scores))


def regenerate_questions_dataset():
    """Regenerate questions with difficulty labels that actually correlate with content."""
    topics_pool = {
        'dsa': {
            'easy': [
                "What is an array and how does it differ from a linked list?",
                "Implement a function to reverse an array in place.",
                "Check if a string is a palindrome.",
                "Find the maximum element in an array.",
                "Implement a stack using an array.",
                "Write a function to count the frequency of elements in an array.",
                "Find the sum of all elements in an array.",
                "Check if two strings are anagrams of each other.",
                "Remove duplicates from a sorted array.",
                "Implement a queue using two stacks.",
                "Find the second largest element in an array.",
                "Merge two sorted arrays into one sorted array.",
            ],
            'medium': [
                "Implement binary search on a rotated sorted array.",
                "Find the longest substring without repeating characters.",
                "Implement a binary search tree with insert and search operations.",
                "Find the kth largest element in an unsorted array.",
                "Check if a binary tree is height-balanced.",
                "Implement BFS and DFS traversal for a graph.",
                "Find all pairs in an array that sum to a given target.",
                "Implement a LRU cache with O(1) get and put.",
                "Find the longest common subsequence of two strings.",
                "Detect a cycle in a linked list using Floyd's algorithm.",
                "Implement merge sort and analyze its time complexity.",
                "Find the number of islands in a 2D binary grid.",
            ],
            'hard': [
                "Solve the 0/1 Knapsack problem using dynamic programming with space optimization.",
                "Find the shortest path in a weighted graph using Dijkstra's algorithm with a priority queue.",
                "Implement a segment tree with lazy propagation for range updates.",
                "Merge K sorted linked lists using a min-heap in O(N log K) time.",
                "Find the median of two sorted arrays in O(log(min(m,n))) time.",
                "Implement a suffix array and use it for pattern matching.",
                "Solve the travelling salesman problem using dynamic programming with bitmask.",
                "Design an algorithm to find the longest increasing subsequence in O(n log n).",
                "Implement a self-balancing AVL tree with rotations.",
                "Find all strongly connected components in a directed graph using Tarjan's algorithm.",
                "Implement a trie with wildcard search support.",
                "Solve the maximum flow problem using Ford-Fulkerson algorithm.",
            ]
        },
        'os': {
            'easy': [
                "What is an operating system? List its main functions.",
                "Explain the difference between a process and a program.",
                "What is a system call? Give examples.",
                "What are the different states of a process?",
                "What is the difference between multiprogramming and multitasking?",
                "What is a PCB (Process Control Block)?",
                "Explain what a context switch is.",
                "What is the role of a scheduler in an OS?",
            ],
            'medium': [
                "Explain the difference between process and thread with examples.",
                "Describe the producer-consumer problem and one solution using semaphores.",
                "Explain various CPU scheduling algorithms: FCFS, SJF, Round Robin.",
                "What is virtual memory and how does demand paging work?",
                "Explain the difference between paging and segmentation.",
                "What is thrashing and how can it be prevented?",
                "Explain the banker's algorithm for deadlock avoidance.",
                "What are the necessary conditions for deadlock?",
            ],
            'hard': [
                "Explain the working of the MLFQ (Multi-Level Feedback Queue) scheduler in detail.",
                "Describe how copy-on-write works in fork() and its performance implications.",
                "Explain how the Linux kernel handles memory mapping with mmap.",
                "Design a solution to the dining philosophers problem that prevents starvation.",
                "Explain the internals of how the ext4 file system manages inodes and journaling.",
                "How does the OS implement demand paging with page replacement using the clock algorithm?",
                "Explain TLB (Translation Lookaside Buffer) shootdown in multiprocessor systems.",
                "Describe how the Linux CFS (Completely Fair Scheduler) works internally.",
            ]
        },
        'dbms': {
            'easy': [
                "What is a primary key in a database?",
                "Explain the difference between DELETE and TRUNCATE in SQL.",
                "What is a foreign key constraint?",
                "Write a SQL query to select all employees with salary greater than 50000.",
                "What is the difference between WHERE and HAVING clause?",
                "What are the different types of joins in SQL?",
                "What is a view in SQL and how is it different from a table?",
                "Explain the difference between CHAR and VARCHAR data types.",
            ],
            'medium': [
                "Explain normalization and describe 1NF, 2NF, 3NF and BCNF with examples.",
                "Write a SQL query to find the second highest salary in an employee table.",
                "Explain ACID properties in database transactions with examples.",
                "What is a transaction deadlock and how is it resolved?",
                "Explain the difference between clustered and non-clustered indexes.",
                "Write a query using window functions to rank employees by salary within departments.",
                "Explain the concept of a transaction isolation level (READ COMMITTED vs SERIALIZABLE).",
                "What is a stored procedure? Write one to calculate running totals.",
            ],
            'hard': [
                "Design a database schema for a social media platform handling millions of users with sharding strategy.",
                "Explain MVCC (Multi-Version Concurrency Control) as implemented in PostgreSQL.",
                "How does B+ tree indexing work internally and why is it preferred over B-tree for databases?",
                "Explain the CAP theorem and how databases like Cassandra and MongoDB make trade-offs.",
                "Design a query optimization plan for a complex JOIN across 5 tables with billions of rows.",
                "Implement a custom database transaction log with WAL (Write-Ahead Logging).",
                "Explain how distributed consensus (Raft/Paxos) is used in distributed databases.",
                "How does CockroachDB achieve serializable isolation in a distributed environment?",
            ]
        },
        'cn': {
            'easy': [
                "What is the OSI model? Name all 7 layers.",
                "What is the difference between TCP and UDP?",
                "What is an IP address? Explain IPv4 vs IPv6.",
                "What is DNS and how does it work?",
                "What is a MAC address?",
                "What is the difference between a hub, switch, and router?",
                "What is a subnet mask and what is it used for?",
                "What is HTTP? How is it different from HTTPS?",
            ],
            'medium': [
                "Explain the TCP three-way handshake process.",
                "What happens when you type a URL in the browser? Explain each step.",
                "Explain how ARP (Address Resolution Protocol) works.",
                "What is NAT (Network Address Translation) and why is it used?",
                "Explain the sliding window protocol in TCP.",
                "What is the difference between symmetric and asymmetric encryption?",
                "How does DHCP assign IP addresses to clients?",
                "Explain how SSL/TLS handshake works.",
            ],
            'hard': [
                "Explain BGP (Border Gateway Protocol) and how autonomous systems exchange routing information.",
                "Design a CDN (Content Delivery Network) architecture for global content distribution.",
                "Explain how TCP congestion control works (slow start, congestion avoidance, fast retransmit).",
                "How does QUIC protocol improve on TCP+TLS and what are its design trade-offs?",
                "Explain the internals of how a load balancer distributes traffic using consistent hashing.",
                "How does IPSec VPN tunnel mode work at the packet level?",
                "Explain multicast routing protocols (PIM-SM) and their use in video streaming.",
                "Describe how a DDoS mitigation system detects and filters attack traffic.",
            ]
        },
        'oops': {
            'easy': [
                "What are the four pillars of Object-Oriented Programming?",
                "What is encapsulation? Give a simple example.",
                "What is the difference between a class and an object?",
                "What is inheritance? Explain with an example.",
                "What is a constructor in OOP?",
                "What are access modifiers (public, private, protected)?",
                "What is method overloading?",
                "What is the difference between a static method and an instance method?",
            ],
            'medium': [
                "Explain polymorphism with runtime and compile-time examples in Java or C++.",
                "What is the difference between an abstract class and an interface?",
                "Explain method overloading vs method overriding with code examples.",
                "What is the diamond problem in multiple inheritance and how do languages solve it?",
                "Explain SOLID principles with practical examples.",
                "What is a copy constructor and when is it called?",
                "Explain the concept of virtual functions and vtable in C++.",
                "What is the difference between shallow copy and deep copy?",
            ],
            'hard': [
                "Design a plugin system using the Strategy and Factory design patterns.",
                "Implement the Observer pattern for a real-time notification system with thread safety.",
                "Explain how the C++ compiler implements virtual dispatch through vtables and vptrs at the assembly level.",
                "Design a generic type-safe container class in C++ using CRTP (Curiously Recurring Template Pattern).",
                "Implement a memory pool allocator using placement new and custom deleters.",
                "Explain the Liskov Substitution Principle and provide a non-trivial violation example with fix.",
                "Design a dependency injection framework from scratch in Java.",
                "Implement the Visitor pattern for an AST (Abstract Syntax Tree) with double dispatch.",
            ]
        },
        'system_design': {
            'easy': [
                "What is a load balancer and why is it needed?",
                "What is horizontal vs vertical scaling?",
                "What is caching? Name some caching strategies.",
                "What is a CDN and how does it help?",
                "What is a message queue? Give an example use case.",
                "What is the difference between SQL and NoSQL databases?",
                "What is an API gateway?",
                "What is microservices architecture?",
            ],
            'medium': [
                "Design a URL shortener like Bitly.",
                "How would you design a rate limiter?",
                "Design a notification system that supports email, SMS, and push notifications.",
                "Explain various load balancing algorithms (Round Robin, Least Connections, IP Hash).",
                "Design a basic chat application with real-time messaging.",
                "How would you design a key-value store like Redis?",
                "Design a file storage service like Google Drive.",
                "How would you design an e-commerce product catalog with search?",
            ],
            'hard': [
                "Design a video streaming platform like YouTube that handles 1 billion daily views.",
                "Design a distributed search engine with crawling, indexing, and ranking at scale.",
                "Design a real-time collaborative document editor like Google Docs with conflict resolution.",
                "Design a global-scale payment processing system with ACID guarantees.",
                "Design Twitter's home timeline with fan-out-on-write vs fan-out-on-read trade-offs.",
                "Design a distributed task scheduler that handles millions of cron jobs with fault tolerance.",
                "Design a real-time ride-matching system like Uber with geospatial indexing.",
                "Design a stock exchange matching engine with sub-millisecond latency.",
            ]
        },
        'aptitude': {
            'easy': [
                "Find the average of 10, 20, 30, 40, and 50.",
                "A train travels 60 km in 1 hour. What is its speed in m/s?",
                "If the cost price is 100 and selling price is 120, what is the profit percentage?",
                "Solve: 15% of 200.",
                "A man walks 5 km in 1 hour. How long to walk 15 km?",
                "Find the simple interest on Rs. 1000 at 10% for 2 years.",
            ],
            'medium': [
                "A train running at 60 km/hr crosses a 200m long platform in 30 seconds. Find the length of the train.",
                "A and B can do a work in 12 days, B alone can do it in 20 days. In how many days can A do it alone?",
                "Find the compound interest on Rs. 10000 at 10% per annum for 2 years compounded annually.",
                "Three pipes can fill a tank in 10, 15, and 20 hours. How long to fill the tank if all three work together?",
                "A boat goes 12 km upstream in 3 hours and 12 km downstream in 2 hours. Find the speed of the current.",
                "In how many ways can 5 people be seated in a row?",
            ],
            'hard': [
                "A sum of money doubles itself at compound interest in 5 years. In how many years will it become 8 times?",
                "12 men can complete a work in 18 days. After 6 days, 4 more men join. How many more days to complete?",
                "Find the probability of drawing 2 red balls from a bag of 5 red and 3 blue balls without replacement.",
                "A clock shows 3:15. What is the angle between the hour and minute hands?",
                "Two trains start simultaneously from stations A and B towards each other at speeds 60 and 40 km/hr. They are 200 km apart. When will they meet and how far from A?",
                "A cistern is filled by pipe A in 10 hours and emptied by pipe B in 12 hours. If both are opened, and A is closed after 5 hours, how long for B to empty the remaining?",
            ]
        }
    }

    questions = []
    # Keep real questions from current dataset
    with open(q_data_path, 'r') as f:
        old_data = json.load(f)
    real_qs = [q for q in old_data if not q['id'].startswith('synthetic')]
    questions.extend(real_qs)

    sync_companies = ['Google', 'Microsoft', 'Amazon', 'TCS', 'Infosys', 'Wipro',
                      'Goldman Sachs', 'JPMorgan Chase', 'Deloitte', 'Adobe', 'Flipkart']

    idx = 0
    # Generate enough per topic per difficulty to get a balanced dataset
    target_per_class_per_topic = 12  # 7 topics * 12 * 3 difficulties = 252 synthetic questions
    for topic, diff_pool in topics_pool.items():
        for diff, templates in diff_pool.items():
            for _ in range(target_per_class_per_topic):
                text_template = random.choice(templates)
                variation = random.choice(["", " Explain in detail.", " Write code.",
                                          " What is the time complexity?", " Give an example.",
                                          " Explain step by step.", " Compare approaches."])
                questions.append({
                    'id': f'synthetic_q_{idx}',
                    'text': text_template + variation,
                    'topic': topic,
                    'difficulty': diff,
                    'companies': [random.choice(sync_companies)],
                    'frequency': random.randint(1, 20),
                    'tags': [topic, diff]
                })
                idx += 1

    random.shuffle(questions)
    df_new = pd.DataFrame(questions)

    # Save
    with open(q_data_path, 'w') as f:
        json.dump(questions, f, indent=2)

    return df_new


# ============================================================
#  ISSUE 2: SELECTION PROBABILITY MODEL
# ============================================================
def diagnose_and_fix_selection():
    print("\n" + "="*70)
    print("  ISSUE 2: SELECTION PROBABILITY MODEL — DIAGNOSIS & FIX")
    print("="*70)

    with open(exp_data_path, 'r') as f:
        data = json.load(f)
    df = pd.DataFrame(data)

    real_count = len([d for d in data if not d['id'].startswith('synthetic')])
    syn_count = len(data) - real_count
    print(f"\n--- Data Breakdown ---")
    print(f"Total rows:     {len(data)}")
    print(f"Real (MongoDB): {real_count}")
    print(f"Synthetic:      {syn_count}")

    print(f"\n--- Root Cause Analysis ---")
    print("In export_training_data.py lines 266-306, the synthetic `outcome` label is")
    print("generated from a simple formula based on the SAME features the model trains on:")
    print("  - Product company: prob = 0.3 if prep_weeks<6, 0.6 if <10, 0.85 if >=10")
    print("  - Service company: prob = 0.5 if prep_weeks<3, else 0.85")
    print("  - Finance company: prob = 0.4 if prep_weeks<6, else 0.8")
    print("  - Consulting:      prob = 0.4 if prep_weeks<4, else 0.75")
    print("")
    print("Additionally, in train_selection.py line 39, resume_match_score is generated")
    print("DIRECTLY from the label: selected -> uniform(65,98), rejected -> uniform(40,75)")
    print("This is DATA LEAKAGE: the feature encodes the label. The model just learns to")
    print("read resume_match_score to get the answer. This explains the 94% accuracy and")
    print("70% feature importance on resume_match_score.")
    print("")
    print("FIX: Regenerate experiences with noisy, non-deterministic outcome labels and")
    print("independent (non-leaked) resume_match_score values.")

    # Regenerate experiences dataset with noise
    print("\n--- Regenerating Experiences Dataset with Realistic Noise ---")
    df_fixed = regenerate_experiences_dataset()
    print(f"New dataset size: {len(df_fixed)} rows")
    print(f"Outcome distribution:\n{df_fixed['outcome'].value_counts()}")

    # Now train the selection model
    print("\n--- Retraining Selection Model ---")
    df_fixed['industry_enc'] = df_fixed['company_industry'].map(INDUSTRY_MAP).fillna(5).astype(int)
    df_fixed['role_enc'] = df_fixed['role_type'].map(ROLE_TYPE_MAP).fillna(0).astype(int)
    df_fixed['prep_weeks_f'] = df_fixed['prep_weeks'].fillna(4).astype(float)
    df_fixed['difficulty_rating_f'] = df_fixed['difficulty_rating'].fillna(3).astype(float)
    df_fixed['num_topics'] = df_fixed['topics_covered'].apply(len).astype(float)
    df_fixed['resume_match_score_f'] = df_fixed['resume_match_score'].astype(float)

    X = df_fixed[['industry_enc', 'role_enc', 'prep_weeks_f', 'difficulty_rating_f',
                   'num_topics', 'resume_match_score_f']].values
    y = df_fixed['outcome'].apply(lambda x: 1 if x == 'selected' else 0).values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    print(f"Split: {len(X_train)} train / {len(X_test)} test")

    clf = XGBClassifier(n_estimators=100, max_depth=4, learning_rate=0.05,
                        random_state=42, eval_metric='logloss')
    clf.fit(X_train, y_train)

    y_train_pred = clf.predict(X_train)
    y_test_pred = clf.predict(X_test)
    y_test_prob = clf.predict_proba(X_test)[:, 1]

    train_acc = accuracy_score(y_train, y_train_pred)
    test_acc = accuracy_score(y_test, y_test_pred)
    prec = precision_score(y_test, y_test_pred)
    rec = recall_score(y_test, y_test_pred)
    f1 = f1_score(y_test, y_test_pred)
    auc = roc_auc_score(y_test, y_test_prob)

    print(f"\nOverfitting Check:")
    print(f"  -> Train Accuracy: {train_acc:.4f}")
    print(f"  -> Test Accuracy:  {test_acc:.4f}")

    print(f"\n--- Test Set Metrics ---")
    print(f"Accuracy:  {test_acc:.4f}")
    print(f"Precision: {prec:.4f}")
    print(f"Recall:    {rec:.4f}")
    print(f"F1 Score:  {f1:.4f}")
    print(f"ROC-AUC:   {auc:.4f}")

    # Feature importances
    feature_names = ['company_industry', 'role_type', 'prep_weeks', 'difficulty_rating',
                     'num_topics_covered', 'resume_match_score']
    importances = clf.feature_importances_.tolist()
    print(f"\n--- Feature Importances ---")
    for name, imp in zip(feature_names, importances):
        print(f"  {name:<22} {imp*100:.1f}%")

    # 5-fold CV
    scores = cross_val_score(clf, X, y, cv=5, scoring='accuracy')
    print(f"\n5-Fold Cross Validation Accuracy:")
    print(f"  -> Fold Scores: {[round(s, 4) for s in scores]}")
    print(f"  -> Mean Score:  {np.mean(scores):.4f}")
    print(f"  -> Std Dev:     {np.std(scores):.4f}")

    # Sanity checks
    print("\n--- Sanity Check Predictions ---")
    test_inputs = [
        ("product", "fulltime", 12, 4.5, 7, 90.0),
        ("service", "intern", 2, 2.0, 2, 50.0),
        ("product", "intern", 4, 4.0, 4, 75.0),
        ("product", "fulltime", 10, 5.0, 6, 45.0),  # strong prep but weak resume
        ("service", "fulltime", 8, 2.0, 5, 85.0),    # easy company, strong resume
    ]
    for ind, role, weeks, diff, num_t, res_s in test_inputs:
        ind_enc = INDUSTRY_MAP[ind]
        role_enc = ROLE_TYPE_MAP[role]
        feat = np.array([[ind_enc, role_enc, weeks, diff, num_t, res_s]])
        prob = clf.predict_proba(feat)[0][1]
        print(f"  {ind:<10} | {role:<8} | {weeks:>2} wks | Diff:{diff} | Topics:{num_t} | Resume:{res_s:>5.1f}% -> {prob*100:.1f}%")

    # Save model
    model_path = os.path.join(models_dir, 'selection_model.pkl')
    model_payload = {
        'model': clf,
        'industry_map': INDUSTRY_MAP,
        'role_type_map': ROLE_TYPE_MAP,
        'feature_names': feature_names,
        'feature_importances': importances
    }
    with open(model_path, 'wb') as f:
        pickle.dump(model_payload, f)
    print(f"\nSaved updated model to {model_path}")

    save_model_metadata('selection_model', {
        'training_date': datetime.now().isoformat(),
        'dataset_size': len(df_fixed),
        'real_rows': real_count,
        'synthetic_rows': len(df_fixed) - real_count,
        'train_accuracy': round(train_acc, 4),
        'test_accuracy': round(test_acc, 4),
        'precision': round(prec, 4),
        'recall': round(rec, 4),
        'f1_score': round(f1, 4),
        'roc_auc': round(auc, 4),
        'cv_mean_accuracy': round(float(np.mean(scores)), 4),
        'cv_std': round(float(np.std(scores)), 4),
        'xgboost_version': xgboost.__version__,
        'sklearn_version': sklearn.__version__,
        'algorithm': 'XGBClassifier (binary)',
        'fix_applied': 'Removed data leakage in resume_match_score, added noise to outcome labels'
    })

    return test_acc, auc


def regenerate_experiences_dataset():
    """Regenerate experiences with non-leaked features and noisy outcomes."""
    random.seed(42)
    np.random.seed(42)

    with open(exp_data_path, 'r') as f:
        old_data = json.load(f)
    real_exps = [e for e in old_data if not e['id'].startswith('synthetic')]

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
    roles_pool = ['SDE', 'Data Analyst', 'Systems Engineer', 'Software Developer', 'Consultant']
    role_type_pool = ['fulltime', 'intern']

    experiences = list(real_exps)
    # Add resume_match_score to real experiences if missing
    for exp in experiences:
        if 'resume_match_score' not in exp:
            exp['resume_match_score'] = round(random.uniform(40, 90), 1)

    for i in range(400):  # Generate 400 synthetic rows for a bigger dataset
        co = random.choice(sync_companies)
        role = random.choice(roles_pool)
        role_type = random.choice(role_type_pool)

        # Generate features INDEPENDENTLY first
        if co['industry'] == 'product':
            prep_weeks = random.randint(2, 16)
            difficulty_rating = random.randint(3, 5)
            topics = ['dsa']
            if random.random() < 0.7: topics.append('oops')
            if prep_weeks > 6 and random.random() < 0.6: topics.append('system_design')
            if prep_weeks > 8 and random.random() < 0.5: topics.append('os')
            if prep_weeks > 4 and random.random() < 0.5: topics.append('dbms')
            topics.append('hr')
        elif co['industry'] == 'service':
            prep_weeks = random.randint(1, 8)
            difficulty_rating = random.randint(1, 3)
            topics = ['aptitude', 'dbms']
            if random.random() < 0.6: topics.append('oops')
            if random.random() < 0.5: topics.append('cn')
            if random.random() < 0.4: topics.append('os')
            topics.append('hr')
        elif co['industry'] == 'finance':
            prep_weeks = random.randint(4, 14)
            difficulty_rating = random.randint(3, 5)
            topics = ['dsa', 'dbms']
            if random.random() < 0.7: topics.append('oops')
            if random.random() < 0.6: topics.append('aptitude')
            topics.append('hr')
        else:
            prep_weeks = random.randint(2, 10)
            difficulty_rating = random.randint(2, 4)
            topics = ['aptitude', 'hr']
            if random.random() < 0.5: topics.append('dbms')
            if random.random() < 0.4: topics.append('oops')

        # Resume match score — INDEPENDENT of outcome (no leakage)
        resume_match_score = round(random.uniform(30, 95), 1)

        # Compute outcome with a NOISY probabilistic formula
        # Base probability from prep weeks and difficulty
        base_prob = 0.5
        base_prob += (prep_weeks - 6) * 0.03        # more prep helps, but modestly
        base_prob += (len(topics) - 3) * 0.04        # more topics helps modestly
        base_prob += (resume_match_score - 60) * 0.005  # resume helps, but not deterministically
        base_prob -= (difficulty_rating - 3) * 0.08   # harder companies hurt

        # Industry modifier
        if co['industry'] == 'service':
            base_prob += 0.10  # easier to get selected at service companies
        elif co['industry'] == 'product':
            base_prob -= 0.05

        # Add significant random noise to prevent formula memorization
        noise = random.gauss(0, 0.15)  # std dev of 15% adds real uncertainty
        final_prob = max(0.05, min(0.95, base_prob + noise))

        outcome = 'selected' if random.random() < final_prob else 'rejected'

        overall_prep = f"Prepared for {prep_weeks} weeks. Covered topics like {', '.join(list(set(topics)))} in depth. Found difficulty rating {difficulty_rating}."

        experiences.append({
            'id': f'synthetic_e_{i}',
            'company': co['name'],
            'company_industry': co['industry'],
            'role': role,
            'role_type': role_type,
            'year': random.choice([2024, 2025, 2026]),
            'outcome': outcome,
            'prep_weeks': prep_weeks,
            'difficulty_rating': difficulty_rating,
            'topics_covered': list(set(topics)),
            'overall_prep': overall_prep,
            'resume_match_score': resume_match_score
        })

    random.shuffle(experiences)
    with open(exp_data_path, 'w') as f:
        json.dump(experiences, f, indent=2)

    return pd.DataFrame(experiences)


# ============================================================
#  ISSUE 3: ROADMAP GENERATOR
# ============================================================
def diagnose_and_fix_roadmap():
    print("\n" + "="*70)
    print("  ISSUE 3: ROADMAP GENERATOR — DIAGNOSIS & FIX")
    print("="*70)

    with open(exp_data_path, 'r') as f:
        data = json.load(f)
    df = pd.DataFrame(data)

    # Check per-topic distribution
    print("\n--- Per-topic Positive Label Count ---")
    y_all = np.array([[1 if t in tc else 0 for t in TOPICS] for tc in df['topics_covered']])
    for idx, topic in enumerate(TOPICS):
        pos = y_all[:, idx].sum()
        neg = len(y_all) - pos
        print(f"  {topic:<15} Positive: {pos:>4}  Negative: {neg:>4}  Ratio: {pos/len(y_all)*100:.1f}%")

    # Preprocess
    df['industry_enc'] = df['company_industry'].map(INDUSTRY_MAP).fillna(5).astype(int)
    df['role_enc'] = df['role_type'].map(ROLE_TYPE_MAP).fillna(0).astype(int)
    df['prep_weeks_f'] = df['prep_weeks'].fillna(4).astype(float)

    X = df[['industry_enc', 'role_enc', 'prep_weeks_f']].values
    y = y_all

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # Hyperparameter tuning per-topic via grid search on a single XGBClassifier
    print(f"\n--- Hyperparameter Tuning (Grid Search) ---")
    param_grid = {
        'n_estimators': [50, 100, 150],
        'max_depth': [3, 4, 5],
        'learning_rate': [0.05, 0.1, 0.2]
    }
    # Do a quick grid search on oops specifically since it's the weakest
    oops_idx = TOPICS.index('oops')
    best_params = None
    best_score = 0
    for n_est in param_grid['n_estimators']:
        for md in param_grid['max_depth']:
            for lr in param_grid['learning_rate']:
                temp_clf = XGBClassifier(n_estimators=n_est, max_depth=md,
                                        learning_rate=lr, random_state=42, eval_metric='logloss')
                scores_cv = cross_val_score(temp_clf, X, y[:, oops_idx], cv=5, scoring='accuracy')
                mean_s = np.mean(scores_cv)
                if mean_s > best_score:
                    best_score = mean_s
                    best_params = {'n_estimators': n_est, 'max_depth': md, 'learning_rate': lr}
    print(f"Best params for oops: {best_params} (CV accuracy: {best_score:.4f})")

    # Train with best params (apply globally)
    base_clf = XGBClassifier(**best_params, random_state=42, eval_metric='logloss')
    clf = MultiOutputClassifier(base_clf)
    clf.fit(X_train, y_train)

    y_train_pred = clf.predict(X_train)
    y_test_pred = clf.predict(X_test)

    print(f"\nSplit: {len(X_train)} train / {len(X_test)} test")
    print(f"\n--- Train vs Test Accuracy per Subject (Tuned) ---")
    for idx, topic in enumerate(TOPICS):
        train_acc = accuracy_score(y_train[:, idx], y_train_pred[:, idx])
        test_acc = accuracy_score(y_test[:, idx], y_test_pred[:, idx])
        test_f1 = f1_score(y_test[:, idx], y_test_pred[:, idx], zero_division=0)
        print(f"  {topic:<15} | Train Acc: {train_acc:.4f} | Test Acc: {test_acc:.4f} | Test F1: {test_f1:.4f}")

    train_exact = accuracy_score(y_train, y_train_pred)
    test_exact = accuracy_score(y_test, y_test_pred)
    h_loss = hamming_loss(y_test, y_test_pred)
    avg_f1 = np.mean([f1_score(y_test[:, i], y_test_pred[:, i], zero_division=0) for i in range(len(TOPICS))])

    print(f"\nOverall Exact-Match Accuracy:")
    print(f"  -> Train: {train_exact:.4f}")
    print(f"  -> Test:  {test_exact:.4f}")
    print(f"Hamming Loss (lower=better): {h_loss:.4f}")
    print(f"Average Per-Subject F1:      {avg_f1:.4f}")

    # 5-fold CV per topic
    print(f"\n--- 5-Fold Cross Validation per Topic ---")
    kf = KFold(n_splits=5, shuffle=True, random_state=42)
    for idx, topic in enumerate(TOPICS):
        scores = []
        for train_idx, val_idx in kf.split(X):
            X_tr, X_val = X[train_idx], X[val_idx]
            y_tr, y_val = y[train_idx, idx], y[val_idx, idx]
            if len(np.unique(y_tr)) <= 1:
                fold_pred = np.full(y_val.shape, y_tr[0])
                scores.append(accuracy_score(y_val, fold_pred))
            else:
                cv_clf = XGBClassifier(**best_params, random_state=42, eval_metric='logloss')
                cv_clf.fit(X_tr, y_tr)
                cv_pred = cv_clf.predict(X_val)
                scores.append(accuracy_score(y_val, cv_pred))
        print(f"  {topic:<15} | Mean: {np.mean(scores):.4f} | Std: {np.std(scores):.4f}")

    # Sanity checks
    print("\n--- Sanity Check Predictions ---")
    test_inputs = [
        ("Google", "fulltime", 10),
        ("TCS", "intern", 2),
        ("Deloitte", "fulltime", 6)
    ]
    def get_industry(name):
        n = name.lower()
        if any(k in n for k in ['google','microsoft','amazon','flipkart','adobe']): return 'product'
        if any(k in n for k in ['tcs','infosys','wipro']): return 'service'
        if any(k in n for k in ['goldman','morgan','jpmorgan']): return 'finance'
        return 'consulting'

    for comp, role, weeks in test_inputs:
        ind = get_industry(comp)
        feat = np.array([[INDUSTRY_MAP[ind], ROLE_TYPE_MAP[role], float(weeks)]])
        pred = clf.predict(feat)[0]
        pred_topics = [TOPICS[i] for i in range(len(TOPICS)) if pred[i] == 1]
        print(f"  {comp} ({ind}) | {role} | {weeks} wks -> {pred_topics}")

    # Save model
    importances = np.mean([est.feature_importances_ for est in clf.estimators_], axis=0)
    feature_names = ['company_industry', 'role_type', 'prep_weeks']
    model_path = os.path.join(models_dir, 'roadmap_model.pkl')
    model_payload = {
        'model': clf,
        'industry_map': INDUSTRY_MAP,
        'role_type_map': ROLE_TYPE_MAP,
        'topics': TOPICS,
        'feature_names': feature_names,
        'feature_importances': importances.tolist()
    }
    with open(model_path, 'wb') as f:
        pickle.dump(model_payload, f)
    print(f"\nSaved updated model to {model_path}")

    save_model_metadata('roadmap_model', {
        'training_date': datetime.now().isoformat(),
        'dataset_size': len(df),
        'real_rows': len([d for d in data if not d['id'].startswith('synthetic')]),
        'synthetic_rows': len([d for d in data if d['id'].startswith('synthetic')]),
        'test_exact_match_accuracy': round(test_exact, 4),
        'hamming_loss': round(h_loss, 4),
        'average_per_subject_f1': round(avg_f1, 4),
        'best_hyperparameters': best_params,
        'xgboost_version': xgboost.__version__,
        'sklearn_version': sklearn.__version__,
        'algorithm': 'MultiOutputClassifier(XGBClassifier)',
        'fix_applied': 'Grid search hyperparameter tuning, increased dataset to 400 synthetic rows'
    })

    return test_exact, avg_f1, h_loss


# ============================================================
#  HELPER: Save model metadata
# ============================================================
def save_model_metadata(model_name, metadata):
    meta_path = os.path.join(models_dir, f'{model_name}_metadata.json')
    with open(meta_path, 'w') as f:
        json.dump(metadata, f, indent=2)
    print(f"Saved metadata to {meta_path}")


# ============================================================
#  MAIN
# ============================================================
if __name__ == '__main__':
    random.seed(42)
    np.random.seed(42)

    # Issue 2 first (regenerates experiences.json which Issue 3 also uses)
    sel_acc, sel_auc = diagnose_and_fix_selection()

    # Issue 3 (uses the regenerated experiences.json)
    road_exact, road_f1, road_hloss = diagnose_and_fix_roadmap()

    # Issue 1 (independent dataset)
    diff_acc, diff_cv = diagnose_and_fix_difficulty()

    print("\n" + "="*70)
    print("  FINAL SUMMARY")
    print("="*70)
    print(f"Selection Probability: Test Acc={sel_acc:.4f}, ROC-AUC={sel_auc:.4f}")
    print(f"Roadmap Generator:     Exact-Match={road_exact:.4f}, Avg F1={road_f1:.4f}, Hamming={road_hloss:.4f}")
    print(f"Question Difficulty:   Test Acc={diff_acc:.4f}, 5-fold CV Mean={diff_cv:.4f}")
