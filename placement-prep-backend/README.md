# Placement Prep Platform — Backend

A Node.js + Express REST API with a Python/Flask ML sidecar service.

---

## 📁 Project Structure

```
placement-prep-backend/
├── src/
│   ├── app.js                   # Express entry point
│   ├── config/
│   │   ├── db.js                # MongoDB connection
│   │   └── cloudinary.js        # Cloudinary config
│   ├── controllers/             # Route handlers
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── companyController.js
│   │   ├── experienceController.js
│   │   ├── questionController.js
│   │   ├── faqController.js
│   │   └── aiController.js
│   ├── middleware/
│   │   ├── authMiddleware.js    # JWT protect + RBAC
│   │   ├── errorMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/                  # Mongoose schemas
│   │   ├── User.js
│   │   ├── Company.js
│   │   ├── Experience.js
│   │   ├── Question.js
│   │   └── FAQ.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── companyRoutes.js
│   │   ├── experienceRoutes.js
│   │   ├── questionRoutes.js
│   │   ├── faqRoutes.js
│   │   └── aiRoutes.js
│   └── utils/
│       ├── generateToken.js
│       ├── sendEmail.js
│       └── apiResponse.js
├── ml-service/                  # Python Flask ML sidecar
│   ├── app.py
│   ├── requirements.txt
│   ├── routes/
│   │   ├── roadmap.py
│   │   ├── resume_match.py
│   │   └── summarize.py
│   └── models/
│       └── decision_tree.py
├── .env.example
└── package.json
```

---

## 🚀 Getting Started

### 1. Clone & install dependencies

```bash
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env
# Fill in your MongoDB URI, JWT secrets, email credentials, Cloudinary keys
```

### 3. Start the Node.js server

```bash
# Development (with hot reload)
npm run dev

# Production
npm start
```

### 4. Start the Flask ML service

```bash
cd ml-service
pip install -r requirements.txt
python app.py
```

---

## 🔗 API Reference

### Auth
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | /api/auth/register | Public | Register student or senior |
| GET  | /api/auth/verify-email/:token | Public | Verify college email |
| POST | /api/auth/login | Public | Login & get JWT |
| POST | /api/auth/forgot-password | Public | Send reset email |
| PUT  | /api/auth/reset-password/:token | Public | Reset password |
| GET  | /api/auth/me | Private | Get current user |

### Users
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | /api/users/leaderboard | Public | Top seniors by credibility |
| GET | /api/users/:id | Public | Get user profile |
| GET | /api/users/:id/experiences | Public | Senior's experiences |
| PUT | /api/users/profile | Private | Update own profile |
| PUT | /api/users/resume | Private | Upload resume |
| GET | /api/users | Admin | List all users |

### Companies
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | /api/companies | Public | List companies (filterable) |
| GET | /api/companies/:slug | Public | Company detail + experiences + top questions |
| POST | /api/companies | Admin | Add company |
| PUT | /api/companies/:id | Admin | Update company |
| DELETE | /api/companies/:id | Admin | Remove company |

### Experiences
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | /api/experiences | Public | List (filter: company, role, year) |
| GET | /api/experiences/:id | Public | Single experience |
| POST | /api/experiences | Senior/Admin | Submit experience |
| PUT | /api/experiences/:id | Author/Admin | Edit experience |
| DELETE | /api/experiences/:id | Author/Admin | Delete experience |
| PUT | /api/experiences/:id/upvote | Private | Upvote / un-upvote |
| PUT | /api/experiences/:id/verify | Admin | Mark verified |

### Questions
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | /api/questions | Public | Question bank (filter: topic, difficulty, company) |
| GET | /api/questions/company/:id/topics | Public | Questions grouped by topic |
| GET | /api/questions/:id | Public | Single question |
| POST | /api/questions | Senior/Admin | Add question |
| PUT | /api/questions/:id/upvote | Private | Upvote question |

### FAQs
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | /api/faqs?company=:id | Public | FAQs sorted by frequency |
| GET | /api/faqs/priority | Public | Must-do questions |
| PUT | /api/faqs/:id/priority | Admin | Set priority |

### AI / ML
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | /api/ai/roadmap | Private | Personalized prep roadmap |
| POST | /api/ai/resume-match | Private | Resume vs company fit |
| POST | /api/ai/summarize/:id | Senior/Admin | Summarize experience |
| GET  | /api/ai/recommendations | Public | Smart question recommendations |

---

## 🧠 ML Endpoints (Flask — port 5001)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /predict/roadmap | Decision tree topic prediction + weekly schedule |
| POST | /predict/resume-match | TF-IDF cosine similarity skill match |
| POST | /summarize | Rule-based experience summarizer |

---

## 🛡️ Auth & Roles

- **student** — browse, search, upvote, AI roadmap
- **senior** — everything above + submit experiences & questions
- **admin** — full access + verify content + manage users

All protected routes require: `Authorization: Bearer <token>`
