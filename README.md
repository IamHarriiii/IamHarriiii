
<div align="center">

<pre>
██╗  ██╗ █████╗ ██████╗ ██╗
██║  ██║██╔══██╗██╔══██╗██║
███████║███████║██████╔╝██║
██╔══██║██╔══██║██╔══██╗██║
██║  ██║██║  ██║██║  ██║██║
╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝
</pre>

### HARINARAYANAN U

**Software Engineer · Backend & Full-Stack · LLM Applications**

`Python` · `FastAPI` · `React` · `PostgreSQL` · `Distributed Systems`

<br/>

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/harinarayanan-u)
[![Email](https://img.shields.io/badge/Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:iamharriiiii@gmail.com)
[![GitHub](https://img.shields.io/badge/GitHub-161B22?style=for-the-badge&logo=github&logoColor=white)](https://github.com/IamHarriiii)
[![Instagram](https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://instagram.com/h.arr.iiiii)
[![Resume](https://img.shields.io/badge/Resume-Download-238636?style=for-the-badge&logo=adobeacrobatreader&logoColor=white)](./assets/HARINARAYANAN_Resume.pdf)
[![LeetCode](https://img.shields.io/badge/LeetCode-FFA116?style=for-the-badge&logo=leetcode&logoColor=black)](https://leetcode.com/u/IamHarriii/)

</div>

---

## `$ whoami`

```yaml
name        : Harinarayanan U
location    : Kollam, Kerala, India

education   : B.Tech Computer Science & Engineering
              Amrita Vishwa Vidyapeetham
              CGPA: 8.11 / 10

focus       : Backend engineering
              Full-stack applications
              LLM-powered systems
              Distributed systems

experience  : 2 software development internships

research    : IEEE IATMSI 2026
              I4Tech 2025

recognition : 2nd Prize & Most Innovative Project
              Evolumin 2025

status      : Open to software engineering opportunities
```

I build backend services and full-stack applications, with a particular interest in reliable systems, AI-powered products, and the engineering behind them.

My work spans Python backend development, REST APIs, database-driven applications, LLM integration, automated testing, and cloud deployment.

---

## `$ cat experience.log`

### `01` — RevGain AI

**Software Developer Intern**  
`Hyderabad, India` · `Sep 2025 — Feb 2026`

<text-placeholder></text-placeholder>

| Metric | Outcome |
|---|---:|
| Complex multi-join SQL generation accuracy | **~85%** |
| API query execution latency | **<600 ms p95** |
| Error reduction | **~40%** |

**Engineering contributions**

- Built and deployed a scalable, multi-tenant Text-to-SQL microservice using FastAPI, PostgreSQL, Docker, and AWS EC2.
- Improved SQL generation using schema linking, few-shot prompting, and retrieval-augmented generation.
- Implemented idempotent request handling, schema-aware SQL generation, and structured input validation.
- Conducted functional and REST API testing, debugging, and code reviews in an Agile development environment.

`FastAPI` `PostgreSQL` `Docker` `AWS EC2` `RAG` `REST APIs`

---

### `02` — TiVo

**Software Developer Intern**  
`Bangalore, India` · `Aug 2024 — Nov 2024`

| Metric | Outcome |
|---|---:|
| AVPlayer buffering incidents | **~25% reduction** |
| Code reviews | **50+** |
| SwiftUI components redesigned | **8+** |

**Engineering contributions**

- Investigated caching, prefetching, and player-state behaviour to reduce AVPlayer buffering incidents.
- Redesigned SwiftUI components to improve UI consistency and maintainability.
- Participated in collaborative code reviews and software development workflows.

`Swift` `SwiftUI` `AVPlayer`

---

## `$ ls projects.log`

### `01` — QueueCtl

**Broker-free distributed job queue**

`Python` · `SQLite WAL` · `Flask` · `Socket.IO` · `Docker`

A lightweight job queue built around SQLite WAL, atomic job claiming, concurrent workers, and reliable asynchronous task execution.

[Repository](https://github.com/IamHarriiii/QueueCtl) · [PyPI Package](https://pypi.org/project/queuectl/)

<details>
<summary><b>Architecture & engineering details</b></summary>

<br/>

**System architecture**

```text
                  CLI
                   |
          +--------+--------+
          |                 |
     Job Queue          Scheduler
          |              (Cron)
          |                 |
          +--------+--------+
                   |
            SQLite Storage
               (WAL)
                   |
          Atomic Job Claims
                   |
          +--------+--------+
          |                 |
       Worker 1          Worker N
          |                 |
          +--------+--------+
                   |
          Retry / Backoff
                   |
             Dead Letter
                Queue

       Flask + Socket.IO
        Monitoring UI
```

**Core engineering decisions**

- **Storage:** SQLite with Write-Ahead Logging for concurrent database access.
- **Concurrency:** Atomic job claiming to coordinate multiple workers without duplicate claims.
- **Reliability:** Retry handling with exponential backoff and Dead Letter Queues.
- **Dependencies:** DAG-based job dependency resolution.
- **Scheduling:** Cron-based recurring task execution.
- **Observability:** Real-time telemetry dashboard for queue health and execution metrics.

**Testing & delivery**

- Published as a Python package on PyPI.
- 86 automated tests across five test suites.
- GitHub Actions CI with testing, linting, and Docker build checks.

</details>

---

### `02` — SONAR

**Explainable emotion-aware music recommendation platform**

`Python` · `React` · `FastAPI` · `PostgreSQL` · `AWS`

A full-stack platform that analyses text and voice inputs to understand emotional context and generate mood-based music recommendations.

[Repository](https://github.com/IamHarriiii/Sonar) · [IEEE Publication](https://ieeexplore.ieee.org/abstract/document/11465594) · [Live Demo](https://d3k28wwqjkwx9j.cloudfront.net)

<details>
<summary><b>Architecture & engineering details</b></summary>

<br/>

**System architecture**

```text
              USER INPUT
             /          \
            /            \
       TEXT INPUT      VOICE INPUT
           |                |
      Text Analysis     Transcription
           |                |
           +-------+--------+
                   |
          Emotion Recognition
                   |
          Confidence-Aware
                Fusion
                   |
          Mood Representation
                   |
         Recommendation Engine
                   |
         Personalized Playlist
                   |
          Explainability Layer
```

**Application engineering**

- Developed reusable React components and login, dashboard, and profile pages.
- Implemented asynchronous FastAPI REST endpoints.
- Added JWT authentication, protected endpoints, and input validation.
- Integrated external LLM, transcription, weather, and YouTube Music services.
- Used PostgreSQL for application data persistence.

**Deployment & quality**

- AWS S3 and CloudFront for frontend deployment.
- AWS EC2 for backend deployment.
- Automated tests and GitHub Actions CI.

**Research**

Co-authored the IEEE IATMSI 2026 paper:

*SONAR: A Hybrid Explainable Emotion-Aware Music Recommendation Framework.*

</details>

---

## `$ pip list`

A categorized inventory of the technologies and engineering concepts I work with.

```text
LANGUAGES
├── Python
├── Java
├── JavaScript
└── SQL

FRONTEND
├── React
├── HTML
└── CSS

BACKEND & DATABASES
├── FastAPI
├── Django REST Framework
├── Flask
├── REST APIs
├── PostgreSQL
├── SQLite
└── Data Modeling

AI & LLM ENGINEERING
├── LLM Integration
├── Prompt Engineering
├── Few-Shot Prompting
└── Retrieval-Augmented Generation

TESTING & QUALITY
├── pytest
├── Automated Testing
├── Functional & API Testing
├── Debugging
├── GitHub Actions
└── Code Reviews

SYSTEMS & CLOUD
├── Distributed Systems
├── Concurrency
├── Fault Tolerance
├── Logging & Telemetry
├── Observability
├── AWS
└── Docker

FOUNDATIONS
├── Data Structures & Algorithms
├── Object-Oriented Programming
├── Computer Networks
└── Agile Development
```

---

## `$ cat awards_and_publications.log`

**`01` — Evolumin 2025**

<badge color="success">2nd Prize</badge> <badge color="success">Most Innovative Project</badge>

**Coreasim — AI-Powered Corneal Biomechanics Platform**

- AI-powered corneal biomechanics platform.
- 3D visualization and finite element analysis (FEA).
- Personalized surgical recommendations.

**`02` — SONAR · IEEE IATMSI 2026**

**SONAR: A Hybrid Explainable Emotion-Aware Music Recommendation Framework**

Co-authored research on multimodal, confidence-aware emotion recognition for music recommendation.

[Read on IEEE Xplore](https://ieeexplore.ieee.org/abstract/document/11465594)

**`03` — PrivMod · I4Tech 2025**

**Federated Learning for Privacy-Preserving Content Moderation**

- Federated CNN–BERT hybrid approach.
- Reported 94% accuracy across 100K+ samples.

[Project repository](https://github.com/IamHarriiii/PrivMod)

---

## `$ git log --stat`

<div align="center">

<img height="165" src="https://github-readme-stats.vercel.app/api?username=IamHarriiii&show_icons=true&hide_border=true&include_all_commits=true&theme=github_dark&bg_color=0d1117&title_color=64ffda&icon_color=64ffda&text_color=8b949e" />

<img height="165" src="https://github-readme-stats.vercel.app/api/top-langs/?username=IamHarriiii&layout=compact&hide_border=true&theme=github_dark&bg_color=0d1117&title_color=64ffda&text_color=8b949e&langs_count=8" />

</div>

---

## `$ ./contributions --city`

<div align="center">

<img src="./assets/contrib-city.svg" width="100%" alt="Isometric city visualization of GitHub contributions" />

</div>

---

## `$ leetcode --profile`

<div align="center">

[![LeetCode Profile](https://img.shields.io/badge/LeetCode-IamHarriii-FFA116?style=for-the-badge&logo=leetcode&logoColor=black)](https://leetcode.com/u/IamHarriii/)

[![LeetCode Repository](https://img.shields.io/badge/Practice_Repository-View_Code-161B22?style=for-the-badge&logo=github&logoColor=white)](https://github.com/IamHarriiii/LeetCode)

</div>

```text
FOCUS
├── Data Structures & Algorithms
├── Problem Solving
├── Algorithmic Patterns
└── Interview Preparation
```

---

<div align="center">

`BUILDING SYSTEMS. SOLVING PROBLEMS. LEARNING CONTINUOUSLY.`

</div>
