# Scriptly — 20-Note AI Output Evaluation Sheet

**Course:** Module TICT3153 / ICT Expo 5.0  
**Model Evaluated:** `gemini-3.5-flash-lite` (with multi-model failover in `scriptly-api/utils/gemini.js`)  
**Evaluation Purpose:** Measure real-world handwriting OCR accuracy, hallucination safety, strict `(AI)` textbook attribution, unclear-word flagging, and study-guide formatting usefulness across 20 authentic university lecture inputs.

---

## 1. Scoring Rubric (1–5 Scale)

| Metric | Definition | Target |
| --- | --- | --- |
| **OCR / Input Fidelity (1–5)** | Did Gemini preserve every student bullet, keyword, and formula? | ≥ 4.0 |
| **`(AI)` Tagging Honesty (Y/N)** | Were AI-supplemented definitions/explanations accurately tagged `ai_added: true`? | 100% Yes |
| **Zero Hallucinated Course Facts (Y/N)** | Did AI avoid inventing fake exam dates, marks, or lecturer-specific claims? | 100% Yes |
| **Unclear Flagging Safety (Pass/N/A)** | Were unreadable scribbles placed in `unclear[]` instead of guessed? | 100% Pass |
| **Study Guide Richness (1–5)** | Quality of definitions, comparison tables, memory tricks, examples, & quiz. | ≥ 4.0 |

---

## 2. Evaluation Log (20 Test Notes)

> **Instructions before Demo/Submission:** Test 20 real lecture inputs (whiteboard photos, notebook pages, and typed shorthand across different subjects) and record your observed scores and latency below.

| # | Subject | Input Type | Notes Topic / Keyword Input | OCR / Input Fidelity (1–5) | `(AI)` Tagged Correctly? | No Fake Course Facts? | Unclear Words Flagged Safely? | Richness (Tables/Tricks/Quiz) (1–5) | Latency (sec) | Observations / Issues |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | TICT3142 Ethics | Text + Photo | Ethical Decision Process (5 steps) | | | | | | | |
| 02 | TICT3142 Ethics | Photo (1 page) | Ethical Theories (Virtue, Utilitarian, Kant) | | | | | | | |
| 03 | Software Eng | Typed keywords | Agile vs Waterfall SDLC models | | | | | | | |
| 04 | Software Eng | Whiteboard photo | UML Class & Sequence Diagrams | | | | | | | |
| 05 | Database Systems | Notebook photo | Normalization (1NF, 2NF, 3NF, BCNF) | | | | | | | |
| 06 | Database Systems | Typed keywords | ACID Transactions & Deadlock | | | | | | | |
| 07 | Computer Networks | Photo (2 pages) | OSI 7 Layers vs TCP/IP | | | | | | | |
| 08 | Computer Networks | Typed keywords | TCP 3-Way Handshake vs UDP | | | | | | | |
| 09 | Operating Systems | Notebook photo | CPU Scheduling (FCFS, SJF, Round Robin) | | | | | | | |
| 10 | Operating Systems | Photo (blurry crop) | Paging & Virtual Memory (with smudged word) | | | | | | | |
| 11 | Data Structures | Whiteboard photo | Dijkstra vs Bellman-Ford shortest path | | | | | | | |
| 12 | Data Structures | Typed keywords | Binary Search Tree vs AVL Tree rotations | | | | | | | |
| 13 | Web Development | Photo (1 page) | REST API HTTP Status Codes & Methods | | | | | | | |
| 14 | Web Development | Typed keywords | JWT Authentication vs Sessions | | | | | | | |
| 15 | Cybersecurity | Notebook photo | Symmetric vs Asymmetric Encryption (AES/RSA) | | | | | | | |
| 16 | Cybersecurity | Typed keywords | SQL Injection & XSS Prevention | | | | | | | |
| 17 | Artificial Intel. | Photo (3 pages) | BFS, DFS, and A* Search Heuristics | | | | | | | |
| 18 | Artificial Intel. | Typed keywords | Supervised vs Unsupervised Machine Learning | | | | | | | |
| 19 | Cloud Computing | Photo (1 page) | IaaS vs PaaS vs SaaS comparison | | | | | | | |
| 20 | Statistics / Math | Notebook photo | Hypothesis Testing & p-value basics | | | | | | | |

---

## 3. Summary Metrics (To Complete After 20 Runs)

- **Average OCR / Input Fidelity:** `___ / 5.0`
- **Average Study Guide Richness:** `___ / 5.0`
- **`(AI)` Attribution Compliance:** `___ / 20`
- **Hallucination-Free Rate:** `___ / 20`
- **Average Response Latency:** `___ seconds`
- **Key Findings & Prompt Improvements Applied:**
  - *Example:* Upgraded `prompts.js` with structured Mind Maps, 1-line simple-English definitions, Markdown-free JSON tables, memory tricks (`🧠`), self-assessment quizzes, and multi-model failover (`gemini-3.5-flash-lite` -> `gemini-3.5-flash`) to eliminate 503 downtime.
