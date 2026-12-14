export interface TaxonomyEntry {
  canonical: string;
  category:
    | 'Programming Language'
    | 'Framework & Library'
    | 'Database'
    | 'AI & Data Science'
    | 'Cloud & DevOps'
    | 'Tools & Systems'
    | 'Security & Networking'
    | 'Hardware & Embedded'
    | 'Design & Product'
    | 'Testing & Quality'
    | 'Soft Skill';
  synonyms: string[];
  prerequisites: string[];
  practicalProject: string;
}

export const SKILL_TAXONOMY: TaxonomyEntry[] = [
  // Programming Languages
  {
    canonical: 'Python',
    category: 'Programming Language',
    synonyms: ['python', 'python3', 'python 3', 'python programming', 'py'],
    prerequisites: [],
    practicalProject: 'Build a CLI CSV data validator and automated report generator using Python standard library and pytest.',
  },
  {
    canonical: 'Java',
    category: 'Programming Language',
    synonyms: ['java', 'java se', 'java ee', 'core java', 'jdk', 'jvm'],
    prerequisites: ['Object-Oriented Programming'],
    practicalProject: 'Develop a multi-threaded bank transaction ledger with clean OOP interfaces and JUnit coverage.',
  },
  {
    canonical: 'JavaScript',
    category: 'Programming Language',
    synonyms: ['javascript', 'js', 'es6', 'ecmascript', 'vanilla js', 'modern javascript'],
    prerequisites: ['HTML', 'CSS'],
    practicalProject: 'Create an interactive browser task manager with async API sync, search filtering, and keyboard shortcuts.',
  },
  {
    canonical: 'TypeScript',
    category: 'Programming Language',
    synonyms: ['typescript', 'ts'],
    prerequisites: ['JavaScript'],
    practicalProject: 'Refactor a REST API client and React state layer into strict discriminated TypeScript types.',
  },
  {
    canonical: 'C',
    category: 'Programming Language',
    synonyms: ['c programming', 'ansi c', 'embedded c'],
    prerequisites: [],
    practicalProject: 'Implement a custom ring buffer and command parser in C with zero memory leaks verified by Valgrind.',
  },
  {
    canonical: 'C++',
    category: 'Programming Language',
    synonyms: ['c++', 'cpp', 'modern c++', 'c++17', 'c++20'],
    prerequisites: ['C', 'Object-Oriented Programming'],
    practicalProject: 'Build an in-memory LRU cache and graph shortest-path solver using Modern C++ STL and smart pointers.',
  },
  {
    canonical: 'HTML',
    category: 'Programming Language',
    synonyms: ['html', 'html5', 'semantic html'],
    prerequisites: [],
    practicalProject: 'Author a WCAG AA accessible multi-section portfolio using semantic landmarks and validated forms.',
  },
  {
    canonical: 'CSS',
    category: 'Programming Language',
    synonyms: ['css', 'css3', 'flexbox', 'css grid', 'scss', 'sass'],
    prerequisites: ['HTML'],
    practicalProject: 'Build a responsive dashboard layout using CSS Grid, custom properties, and fluid typography.',
  },
  {
    canonical: 'Bash',
    category: 'Programming Language',
    synonyms: ['bash', 'shell scripting', 'shell script', 'sh', 'zsh'],
    prerequisites: ['Linux'],
    practicalProject: 'Write an automated Linux log rotation, disk-alert, and backup script verified with ShellCheck.',
  },
  {
    canonical: 'Dart',
    category: 'Programming Language',
    synonyms: ['dart', 'dart programming'],
    prerequisites: ['Object-Oriented Programming'],
    practicalProject: 'Build an async weather CLI and state model package in Dart with null-safety tests.',
  },
  {
    canonical: 'Kotlin',
    category: 'Programming Language',
    synonyms: ['kotlin', 'android kotlin', 'jetpack compose'],
    prerequisites: ['Object-Oriented Programming'],
    practicalProject: 'Build an offline-first Android expense tracker using Kotlin coroutines and Jetpack Compose.',
  },
  {
    canonical: 'Swift',
    category: 'Programming Language',
    synonyms: ['swift', 'swiftui', 'ios development'],
    prerequisites: ['Object-Oriented Programming'],
    practicalProject: 'Create a SwiftUI study session planner with local persistence and adaptive dark mode.',
  },

  // Frameworks & Libraries
  {
    canonical: 'React',
    category: 'Framework & Library',
    synonyms: ['react', 'reactjs', 'react.js', 'react hooks'],
    prerequisites: ['JavaScript', 'HTML', 'CSS'],
    practicalProject: 'Build a filterable analytics dashboard in React with reusable table hooks and optimistic UI updates.',
  },
  {
    canonical: 'Next.js',
    category: 'Framework & Library',
    synonyms: ['next.js', 'nextjs', 'next js'],
    prerequisites: ['React', 'TypeScript'],
    practicalProject: 'Deploy a full-stack study notes portal with Next.js App Router, server actions, and search.',
  },
  {
    canonical: 'Node.js',
    category: 'Framework & Library',
    synonyms: ['node.js', 'nodejs', 'node js', 'express', 'expressjs', 'express.js'],
    prerequisites: ['JavaScript'],
    practicalProject: 'Create an authenticated Express REST API with rate limiting, input validation, and PostgreSQL storage.',
  },
  {
    canonical: 'Tailwind CSS',
    category: 'Framework & Library',
    synonyms: ['tailwind', 'tailwind css', 'tailwindcss'],
    prerequisites: ['CSS'],
    practicalProject: 'Craft a modular dark-mode SaaS component library using Tailwind CSS design tokens.',
  },
  {
    canonical: 'Django',
    category: 'Framework & Library',
    synonyms: ['django', 'django rest framework', 'drf'],
    prerequisites: ['Python', 'SQL'],
    practicalProject: 'Build a multi-role course registration portal with Django ORM, migrations, and DRF endpoints.',
  },
  {
    canonical: 'FastAPI',
    category: 'Framework & Library',
    synonyms: ['fastapi', 'fast api'],
    prerequisites: ['Python', 'REST API'],
    practicalProject: 'Ship a typed async ML inference API with FastAPI, Pydantic validation, and Swagger documentation.',
  },
  {
    canonical: 'Flask',
    category: 'Framework & Library',
    synonyms: ['flask', 'python flask'],
    prerequisites: ['Python'],
    practicalProject: 'Develop a lightweight RESTful bookmarking service in Flask with SQLAlchemy models.',
  },
  {
    canonical: 'Spring Boot',
    category: 'Framework & Library',
    synonyms: ['spring boot', 'springboot', 'spring framework', 'spring mvc'],
    prerequisites: ['Java', 'SQL'],
    practicalProject: 'Build an order management microservice using Spring Boot, Spring Data JPA, and PostgreSQL.',
  },
  {
    canonical: 'React Native',
    category: 'Framework & Library',
    synonyms: ['react native', 'react-native', 'expo'],
    prerequisites: ['JavaScript', 'React'],
    practicalProject: 'Develop a cross-platform campus event discovery mobile app with offline caching.',
  },
  {
    canonical: 'Flutter',
    category: 'Framework & Library',
    synonyms: ['flutter', 'flutter sdk'],
    prerequisites: ['Dart'],
    practicalProject: 'Build a responsive cross-platform habit tracker with custom charts in Flutter.',
  },

  // Databases
  {
    canonical: 'SQL',
    category: 'Database',
    synonyms: ['sql', 'structured query language', 't-sql', 'pl/sql', 'sqlite'],
    prerequisites: [],
    practicalProject: 'Design a normalized e-commerce schema and write 15 analytical window-function SQL queries.',
  },
  {
    canonical: 'PostgreSQL',
    category: 'Database',
    synonyms: ['postgresql', 'postgres', 'psql'],
    prerequisites: ['SQL'],
    practicalProject: 'Benchmark B-tree vs GIN indexes on a 100k-row PostgreSQL dataset using EXPLAIN ANALYZE.',
  },
  {
    canonical: 'MySQL',
    category: 'Database',
    synonyms: ['mysql', 'mariadb'],
    prerequisites: ['SQL'],
    practicalProject: 'Build a transactional inventory database in MySQL with stored procedures and backup automation.',
  },
  {
    canonical: 'MongoDB',
    category: 'Database',
    synonyms: ['mongodb', 'mongo', 'nosql', 'mongoose'],
    prerequisites: [],
    practicalProject: 'Model a product catalog and write multi-stage aggregation pipelines in MongoDB.',
  },
  {
    canonical: 'Redis',
    category: 'Database',
    synonyms: ['redis', 'in-memory cache'],
    prerequisites: ['Database Management'],
    practicalProject: 'Implement a sliding-window API rate limiter and response cache using Redis.',
  },
  {
    canonical: 'Database Management',
    category: 'Database',
    synonyms: ['database management', 'dbms', 'relational databases', 'database administration', 'rdbms'],
    prerequisites: ['SQL'],
    practicalProject: 'Document an end-to-end database normalization, backup recovery, and role access plan.',
  },
  {
    canonical: 'Data Modeling',
    category: 'Database',
    synonyms: ['data modeling', 'er modeling', 'schema design', 'star schema'],
    prerequisites: ['SQL'],
    practicalProject: 'Design both an OLTP 3NF schema and an OLAP star schema for a retail analytics warehouse.',
  },
  {
    canonical: 'Performance Tuning',
    category: 'Database',
    synonyms: ['performance tuning', 'query optimization', 'sql tuning'],
    prerequisites: ['SQL', 'PostgreSQL'],
    practicalProject: 'Profile and reduce slow analytical SQL query execution times by over 60% using composite indexes.',
  },
  {
    canonical: 'Firebase',
    category: 'Database',
    synonyms: ['firebase', 'firestore', 'firebase auth'],
    prerequisites: [],
    practicalProject: 'Build a real-time synchronized study group checklist backed by Firestore security rules.',
  },
  {
    canonical: 'Vector Databases',
    category: 'Database',
    synonyms: ['vector databases', 'vector database', 'pinecone', 'weaviate', 'faiss', 'chroma', 'pgvector'],
    prerequisites: ['Python', 'NLP'],
    practicalProject: 'Index 500 academic abstracts into a vector store and benchmark semantic top-k retrieval precision.',
  },

  // AI & Data Science
  {
    canonical: 'Statistics',
    category: 'AI & Data Science',
    synonyms: ['statistics', 'probability', 'statistical analysis', 'hypothesis testing', 'a/b testing', 'inferential statistics'],
    prerequisites: [],
    practicalProject: 'Conduct a rigorous A/B conversion experiment analysis with confidence intervals and p-value power checks.',
  },
  {
    canonical: 'Pandas',
    category: 'AI & Data Science',
    synonyms: ['pandas', 'dataframes', 'python pandas'],
    prerequisites: ['Python'],
    practicalProject: 'Build an automated data cleaning and cohort retention pipeline over a 50k-row transaction CSV.',
  },
  {
    canonical: 'NumPy',
    category: 'AI & Data Science',
    synonyms: ['numpy', 'numerical python'],
    prerequisites: ['Python'],
    practicalProject: 'Implement vectorized linear regression and cosine similarity from scratch using NumPy broadcasting.',
  },
  {
    canonical: 'Data Visualization',
    category: 'AI & Data Science',
    synonyms: ['data visualization', 'matplotlib', 'seaborn', 'plotly', 'charts', 'visual analytics'],
    prerequisites: ['Python'],
    practicalProject: 'Publish an interactive multi-chart narrative analyzing regional placement and skill trends.',
  },
  {
    canonical: 'Data Cleaning',
    category: 'AI & Data Science',
    synonyms: ['data cleaning', 'data wrangling', 'data preprocessing', 'etl'],
    prerequisites: ['Pandas'],
    practicalProject: 'Create a reproducible ETL notebook handling missing values, outliers, and schema drift.',
  },
  {
    canonical: 'Machine Learning',
    category: 'AI & Data Science',
    synonyms: ['machine learning', 'ml', 'supervised learning', 'predictive modeling', 'classification', 'regression'],
    prerequisites: ['Python', 'Statistics', 'Pandas'],
    practicalProject: 'Train, cross-validate, and explain a customer churn classifier with ROC-AUC and SHAP feature importance.',
  },
  {
    canonical: 'Scikit-learn',
    category: 'AI & Data Science',
    synonyms: ['scikit-learn', 'sklearn', 'scikit learn'],
    prerequisites: ['Python', 'Machine Learning'],
    practicalProject: 'Construct a leakage-free Scikit-learn Pipeline with ColumnTransformer and GridSearchCV.',
  },
  {
    canonical: 'Deep Learning',
    category: 'AI & Data Science',
    synonyms: ['deep learning', 'neural networks', 'cnn', 'rnn', 'transformers', 'dl'],
    prerequisites: ['Python', 'Machine Learning'],
    practicalProject: 'Train and evaluate an image or text neural classifier with learning-rate scheduling and confusion matrix.',
  },
  {
    canonical: 'PyTorch',
    category: 'AI & Data Science',
    synonyms: ['pytorch', 'torch'],
    prerequisites: ['Python', 'Deep Learning'],
    practicalProject: 'Implement a custom PyTorch Dataset, training loop, and ONNX export for a multi-class classifier.',
  },
  {
    canonical: 'TensorFlow',
    category: 'AI & Data Science',
    synonyms: ['tensorflow', 'keras', 'tf'],
    prerequisites: ['Python', 'Deep Learning'],
    practicalProject: 'Build and serve a Keras image classification pipeline with data augmentation and TensorBoard logs.',
  },
  {
    canonical: 'NLP',
    category: 'AI & Data Science',
    synonyms: ['nlp', 'natural language processing', 'text mining', 'hugging face', 'spacy', 'nltk', 'tf-idf'],
    prerequisites: ['Python', 'Machine Learning'],
    practicalProject: 'Build a resume-to-role semantic matcher using TF-IDF, cosine similarity, and entity extraction.',
  },
  {
    canonical: 'LLM Engineering',
    category: 'AI & Data Science',
    synonyms: ['llm', 'llm engineering', 'generative ai', 'genai', 'rag', 'langchain', 'retrieval augmented generation'],
    prerequisites: ['Python', 'NLP', 'REST API'],
    practicalProject: 'Build a citation-grounded RAG Q&A assistant with structured JSON evaluation metrics.',
  },
  {
    canonical: 'Prompt Engineering',
    category: 'AI & Data Science',
    synonyms: ['prompt engineering', 'prompt design', 'few-shot prompting'],
    prerequisites: [],
    practicalProject: 'Create an automated prompt evaluation suite comparing zero-shot vs structured-schema extraction accuracy.',
  },
  {
    canonical: 'MLOps',
    category: 'AI & Data Science',
    synonyms: ['mlops', 'mlflow', 'model deployment', 'model monitoring', 'kubeflow'],
    prerequisites: ['Machine Learning', 'Docker', 'CI/CD'],
    practicalProject: 'Containerize a versioned ML API with automated drift checks, model registry, and CI smoke tests.',
  },
  {
    canonical: 'Feature Engineering',
    category: 'AI & Data Science',
    synonyms: ['feature engineering', 'feature selection', 'dimensionality reduction'],
    prerequisites: ['Pandas', 'Machine Learning'],
    practicalProject: 'Run an ablation study showing validation F1 improvements from domain-engineered tabular features.',
  },
  {
    canonical: 'Jupyter',
    category: 'AI & Data Science',
    synonyms: ['jupyter', 'jupyter notebook', 'google colab', 'notebooks'],
    prerequisites: ['Python'],
    practicalProject: 'Publish a clean, reproducible exploratory data analysis notebook with executive markdown takeaways.',
  },
  {
    canonical: 'Excel',
    category: 'AI & Data Science',
    synonyms: ['excel', 'microsoft excel', 'spreadsheets', 'pivot tables', 'power query'],
    prerequisites: [],
    practicalProject: 'Build a dynamic cohort and financial variance model using PivotTables, XLOOKUP, and Power Query.',
  },
  {
    canonical: 'Power BI',
    category: 'AI & Data Science',
    synonyms: ['power bi', 'powerbi', 'dax'],
    prerequisites: ['Excel', 'Data Visualization'],
    practicalProject: 'Create an interactive executive sales and KPI drill-down dashboard using DAX measures in Power BI.',
  },
  {
    canonical: 'Tableau',
    category: 'AI & Data Science',
    synonyms: ['tableau', 'tableau desktop', 'tableau public'],
    prerequisites: ['Data Visualization'],
    practicalProject: 'Publish a multi-sheet Tableau Public story visualizing regional hiring demand and salary bands.',
  },

  // Cloud & DevOps
  {
    canonical: 'Cloud Computing',
    category: 'Cloud & DevOps',
    synonyms: ['cloud computing', 'cloud architecture', 'cloud', 'iaas', 'paas', 'serverless'],
    prerequisites: ['Linux', 'Networking'],
    practicalProject: 'Architect and document a high-availability 3-tier web application with cost estimates and IAM boundaries.',
  },
  {
    canonical: 'AWS',
    category: 'Cloud & DevOps',
    synonyms: ['aws', 'amazon web services', 'ec2', 's3', 'aws lambda', 'iam'],
    prerequisites: ['Cloud Computing'],
    practicalProject: 'Deploy a serverless document processing workflow using S3, Lambda, API Gateway, and least-privilege IAM.',
  },
  {
    canonical: 'Azure',
    category: 'Cloud & DevOps',
    synonyms: ['azure', 'microsoft azure'],
    prerequisites: ['Cloud Computing'],
    practicalProject: 'Deploy a containerized REST API on Azure Container Apps with Key Vault secrets.',
  },
  {
    canonical: 'GCP',
    category: 'Cloud & DevOps',
    synonyms: ['gcp', 'google cloud', 'google cloud platform', 'cloud run', 'bigquery'],
    prerequisites: ['Cloud Computing'],
    practicalProject: 'Ship an autoscaling Cloud Run microservice integrated with Cloud SQL and structured logging.',
  },
  {
    canonical: 'Docker',
    category: 'Cloud & DevOps',
    synonyms: ['docker', 'containers', 'containerization', 'dockerfile', 'docker compose'],
    prerequisites: ['Linux'],
    practicalProject: 'Containerize a full-stack app + database using multi-stage Dockerfiles and Docker Compose healthchecks.',
  },
  {
    canonical: 'Kubernetes',
    category: 'Cloud & DevOps',
    synonyms: ['kubernetes', 'k8s', 'helm', 'eks', 'gke'],
    prerequisites: ['Docker', 'Linux'],
    practicalProject: 'Deploy a multi-replica stateless API with rolling updates, readiness probes, and HorizontalPodAutoscaler.',
  },
  {
    canonical: 'Terraform',
    category: 'Cloud & DevOps',
    synonyms: ['terraform', 'infrastructure as code', 'iac'],
    prerequisites: ['Cloud Computing'],
    practicalProject: 'Provision a reproducible VPC, subnet, and managed container environment using modular Terraform configs.',
  },
  {
    canonical: 'CI/CD',
    category: 'Cloud & DevOps',
    synonyms: ['ci/cd', 'cicd', 'github actions', 'jenkins', 'gitlab ci', 'continuous integration'],
    prerequisites: ['Git'],
    practicalProject: 'Configure a GitHub Actions workflow running type-checks, unit tests, security lints, and Docker builds.',
  },
  {
    canonical: 'Monitoring',
    category: 'Cloud & DevOps',
    synonyms: ['monitoring', 'observability', 'prometheus', 'grafana', 'datadog', 'logging'],
    prerequisites: ['Linux', 'Docker'],
    practicalProject: 'Instrument an Express/FastAPI service with Prometheus latency histograms and Grafana SLO dashboards.',
  },
  {
    canonical: 'Ansible',
    category: 'Cloud & DevOps',
    synonyms: ['ansible', 'configuration management'],
    prerequisites: ['Linux', 'Bash'],
    practicalProject: 'Author an idempotent Ansible playbook to harden SSH, install Docker, and configure Nginx.',
  },

  // Tools & Core CS
  {
    canonical: 'Git',
    category: 'Tools & Systems',
    synonyms: ['git', 'github', 'gitlab', 'version control', 'git workflow'],
    prerequisites: [],
    practicalProject: 'Maintain a clean feature-branch repository with conventional commits, PR reviews, and release tags.',
  },
  {
    canonical: 'Linux',
    category: 'Tools & Systems',
    synonyms: ['linux', 'ubuntu', 'unix', 'centos', 'systemd', 'command line'],
    prerequisites: [],
    practicalProject: 'Configure a secure Linux VM with systemd service units, UFW firewall rules, and log inspection.',
  },
  {
    canonical: 'REST API',
    category: 'Tools & Systems',
    synonyms: ['rest api', 'restful api', 'rest apis', 'api development', 'http apis', 'openapi', 'swagger'],
    prerequisites: [],
    practicalProject: 'Design and document a versioned OpenAPI 3.0 REST API with pagination, error codes, and auth.',
  },
  {
    canonical: 'Data Structures',
    category: 'Tools & Systems',
    synonyms: ['data structures', 'dsa', 'trees', 'graphs', 'linked lists', 'hash maps'],
    prerequisites: [],
    practicalProject: 'Build an autocomplete search trie and priority-queue task scheduler with benchmarked Big-O complexity.',
  },
  {
    canonical: 'Algorithms',
    category: 'Tools & Systems',
    synonyms: ['algorithms', 'algorithm design', 'dynamic programming', 'competitive programming'],
    prerequisites: ['Data Structures'],
    practicalProject: 'Create an interactive pathfinding comparator benchmarking BFS, Dijkstra, and A* on weighted grids.',
  },
  {
    canonical: 'Object-Oriented Programming',
    category: 'Tools & Systems',
    synonyms: ['object-oriented programming', 'oop', 'oops', 'solid principles', 'design patterns'],
    prerequisites: [],
    practicalProject: 'Refactor a monolithic billing module using Strategy, Factory, and Repository patterns.',
  },
  {
    canonical: 'System Design',
    category: 'Tools & Systems',
    synonyms: ['system design', 'distributed systems', 'scalability', 'software architecture'],
    prerequisites: ['Database Management', 'REST API'],
    practicalProject: 'Write an architecture RFC for a URL shortener handling 10k RPS covering sharding, caching, and failover.',
  },
  {
    canonical: 'Microservices',
    category: 'Tools & Systems',
    synonyms: ['microservices', 'service-oriented architecture', 'message queues', 'kafka'],
    prerequisites: ['REST API', 'Docker'],
    practicalProject: 'Split an order & notification workflow into two Dockerized services communicating over an event queue.',
  },
  {
    canonical: 'Maven',
    category: 'Tools & Systems',
    synonyms: ['maven', 'gradle', 'java build tools'],
    prerequisites: ['Java'],
    practicalProject: 'Configure a multi-module Maven project with automated checkstyle and integration test profiles.',
  },

  // Security & Networking
  {
    canonical: 'Networking',
    category: 'Security & Networking',
    synonyms: ['networking', 'computer networks', 'network administration', 'routing', 'switching', 'dns'],
    prerequisites: [],
    practicalProject: 'Design and simulate a segmented multi-VLAN enterprise office network with routing tables and DNS.',
  },
  {
    canonical: 'TCP/IP',
    category: 'Security & Networking',
    synonyms: ['tcp/ip', 'tcp', 'udp', 'ip subnetting', 'osi model', 'wireshark'],
    prerequisites: ['Networking'],
    practicalProject: 'Capture and dissect TLS handshakes, DNS lookups, and TCP retransmissions using Wireshark.',
  },
  {
    canonical: 'Cybersecurity',
    category: 'Security & Networking',
    synonyms: ['cybersecurity', 'information security', 'infosec', 'application security', 'owasp', 'network defense'],
    prerequisites: ['Networking', 'Linux'],
    practicalProject: 'Conduct an OWASP Top 10 defensive code review on a sample web app and write verified patch tests.',
  },
  {
    canonical: 'Security Auditing',
    category: 'Security & Networking',
    synonyms: ['security auditing', 'vulnerability assessment', 'risk assessment', 'compliance', 'nist'],
    prerequisites: ['Cybersecurity'],
    practicalProject: 'Produce a structured CIS/NIST security posture checklist and remediation report for a staging server.',
  },
  {
    canonical: 'Ethical Hacking',
    category: 'Security & Networking',
    synonyms: ['ethical hacking', 'penetration testing', 'pentesting', 'burp suite', 'nmap'],
    prerequisites: ['Networking', 'Cybersecurity'],
    practicalProject: 'Complete a documented authorized lab penetration test covering reconnaissance, triage, and fixes.',
  },
  {
    canonical: 'Cryptography',
    category: 'Security & Networking',
    synonyms: ['cryptography', 'encryption', 'tls', 'pki', 'hashing'],
    prerequisites: ['Cybersecurity'],
    practicalProject: 'Build a secure envelope-encryption utility using AES-GCM, scrypt key derivation, and HMAC verification.',
  },
  {
    canonical: 'SIEM',
    category: 'Security & Networking',
    synonyms: ['siem', 'splunk', 'elastic security', 'soc', 'log correlation'],
    prerequisites: ['Linux', 'Cybersecurity'],
    practicalProject: 'Ingest sample auth logs into a SIEM parser and author correlation rules for brute-force detection.',
  },
  {
    canonical: 'Cloud Security',
    category: 'Security & Networking',
    synonyms: ['cloud security', 'iam security', 'zero trust', 'devsecops'],
    prerequisites: ['Cloud Computing', 'Cybersecurity'],
    practicalProject: 'Audit a cloud deployment for public buckets, wildcard IAM policies, and missing encryption-at-rest.',
  },
  {
    canonical: 'Incident Response',
    category: 'Security & Networking',
    synonyms: ['incident response', 'threat hunting', 'forensics', 'ir playbook'],
    prerequisites: ['Cybersecurity', 'SIEM'],
    practicalProject: 'Author an actionable phishing and credential-compromise containment playbook following NIST SP 800-61.',
  },
  {
    canonical: 'Network Security',
    category: 'Security & Networking',
    synonyms: ['network security', 'ids', 'ips', 'packet filtering'],
    prerequisites: ['Networking', 'TCP/IP'],
    practicalProject: 'Configure stateful firewall ACLs and intrusion detection alerts on a simulated DMZ network.',
  },
  {
    canonical: 'Cisco',
    category: 'Security & Networking',
    synonyms: ['cisco', 'ccna', 'cisco ios', 'packet tracer'],
    prerequisites: ['Networking'],
    practicalProject: 'Configure OSPF routing, VLAN trunking, and DHCP failover across a 3-router Cisco Packet Tracer topology.',
  },
  {
    canonical: 'Firewalls',
    category: 'Security & Networking',
    synonyms: ['firewalls', 'firewall', 'iptables', 'ufw', 'waf'],
    prerequisites: ['Networking'],
    practicalProject: 'Design least-privilege ingress/egress firewall rules for a web, API, and isolated database tier.',
  },
  {
    canonical: 'VPN',
    category: 'Security & Networking',
    synonyms: ['vpn', 'wireguard', 'ipsec', 'openvpn'],
    prerequisites: ['Networking', 'TCP/IP'],
    practicalProject: 'Deploy a peer-to-peer WireGuard VPN tunnel between two cloud instances and verify encrypted routing.',
  },

  // Hardware & Embedded
  {
    canonical: 'Embedded Systems',
    category: 'Hardware & Embedded',
    synonyms: ['embedded systems', 'firmware', 'embedded firmware', 'bare metal'],
    prerequisites: ['C', 'Digital Electronics'],
    practicalProject: 'Develop interrupt-driven sensor acquisition firmware with low-power sleep states on an ARM MCU.',
  },
  {
    canonical: 'Microcontrollers',
    category: 'Hardware & Embedded',
    synonyms: ['microcontrollers', 'mcu', 'stm32', 'arduino', 'esp32', 'arm cortex'],
    prerequisites: ['C'],
    practicalProject: 'Interface an OLED display and temperature sensor over I2C/SPI on STM32 or ESP32.',
  },
  {
    canonical: 'Digital Electronics',
    category: 'Hardware & Embedded',
    synonyms: ['digital electronics', 'digital logic', 'vhdl', 'verilog', 'fpga', 'circuit design'],
    prerequisites: [],
    practicalProject: 'Design and simulate a finite state machine traffic controller with timing diagrams.',
  },
  {
    canonical: 'RTOS',
    category: 'Hardware & Embedded',
    synonyms: ['rtos', 'freertos', 'real-time operating system'],
    prerequisites: ['C', 'Embedded Systems'],
    practicalProject: 'Implement a multi-task FreeRTOS telemetry logger using thread-safe queues and hardware timers.',
  },
  {
    canonical: 'IoT',
    category: 'Hardware & Embedded',
    synonyms: ['iot', 'internet of things', 'mqtt', 'edge computing'],
    prerequisites: ['Microcontrollers', 'Networking'],
    practicalProject: 'Stream encrypted ESP32 environmental readings over MQTT to a real-time web dashboard.',
  },
  {
    canonical: 'PCB Design',
    category: 'Hardware & Embedded',
    synonyms: ['pcb design', 'kicad', 'altium', 'schematic capture'],
    prerequisites: ['Digital Electronics'],
    practicalProject: 'Create a 2-layer KiCad schematic and PCB layout for a USB-C powered sensor breakout board.',
  },
  {
    canonical: 'Communication Protocols',
    category: 'Hardware & Embedded',
    synonyms: ['communication protocols', 'uart', 'spi', 'i2c', 'can bus'],
    prerequisites: ['Microcontrollers'],
    practicalProject: 'Write a clean C driver decoding framed UART and SPI packets with CRC-8 checksum validation.',
  },

  // Design & Product
  {
    canonical: 'Figma',
    category: 'Design & Product',
    synonyms: ['figma', 'figma prototyping', 'auto layout'],
    prerequisites: [],
    practicalProject: 'Create a responsive component kit in Figma with variables, auto-layout, and developer specs.',
  },
  {
    canonical: 'UI/UX Design',
    category: 'Design & Product',
    synonyms: ['ui/ux', 'ui/ux design', 'ux design', 'ui design', 'user experience', 'interaction design'],
    prerequisites: [],
    practicalProject: 'Redesign a complex multi-step student onboarding flow with heuristic critique and usability tests.',
  },
  {
    canonical: 'Wireframing',
    category: 'Design & Product',
    synonyms: ['wireframing', 'wireframes', 'low-fidelity design', 'information architecture'],
    prerequisites: [],
    practicalProject: 'Map complete user flows and low-fidelity wireframes for a mobile transit booking experience.',
  },
  {
    canonical: 'Prototyping',
    category: 'Design & Product',
    synonyms: ['prototyping', 'interactive prototype', 'clickable prototype'],
    prerequisites: ['Figma', 'Wireframing'],
    practicalProject: 'Deliver an interactive high-fidelity prototype tested with 5 users and annotated iteration notes.',
  },
  {
    canonical: 'User Research',
    category: 'Design & Product',
    synonyms: ['user research', 'usability testing', 'user interviews', 'personas'],
    prerequisites: [],
    practicalProject: 'Conduct 5 moderated usability interviews and synthesize affinity maps into prioritized product insights.',
  },
  {
    canonical: 'Design Systems',
    category: 'Design & Product',
    synonyms: ['design systems', 'component library', 'design tokens'],
    prerequisites: ['Figma', 'UI/UX Design'],
    practicalProject: 'Document a color, typography, spacing, and accessible button token system shared between Figma and CSS.',
  },
  {
    canonical: 'Mobile UI',
    category: 'Design & Product',
    synonyms: ['mobile ui', 'mobile design', 'responsive mobile'],
    prerequisites: ['UI/UX Design'],
    practicalProject: 'Design thumb-zone friendly mobile screens adhering to 44px touch targets and adaptive dark themes.',
  },
  {
    canonical: 'Web Accessibility',
    category: 'Design & Product',
    synonyms: ['web accessibility', 'a11y', 'wcag', 'aria'],
    prerequisites: ['HTML', 'CSS'],
    practicalProject: 'Audit and remediate a web application to WCAG 2.1 AA contrast, keyboard focus, and screen-reader parity.',
  },
  {
    canonical: 'Requirements Analysis',
    category: 'Design & Product',
    synonyms: ['requirements analysis', 'business analysis', 'prd', 'user stories', 'process mapping'],
    prerequisites: [],
    practicalProject: 'Author a complete Product Requirements Document with BPMN flowcharts, KPIs, and acceptance criteria.',
  },

  // Testing & Quality
  {
    canonical: 'Software Testing',
    category: 'Testing & Quality',
    synonyms: ['software testing', 'qa', 'quality assurance', 'manual testing', 'regression testing', 'test automation'],
    prerequisites: [],
    practicalProject: 'Create a risk-based test plan, boundary test matrix, and automated regression report for a web app.',
  },
  {
    canonical: 'Unit Testing',
    category: 'Testing & Quality',
    synonyms: ['unit testing', 'pytest', 'jest', 'vitest', 'junit', 'tdd'],
    prerequisites: [],
    practicalProject: 'Achieve 90%+ meaningful branch coverage on a core calculation engine using parameterized unit tests.',
  },
  {
    canonical: 'Selenium',
    category: 'Testing & Quality',
    synonyms: ['selenium', 'selenium webdriver'],
    prerequisites: ['Software Testing'],
    practicalProject: 'Build a Page-Object-Model Selenium suite validating authentication and checkout workflows.',
  },
  {
    canonical: 'Playwright',
    category: 'Testing & Quality',
    synonyms: ['playwright', 'cypress', 'e2e testing'],
    prerequisites: ['JavaScript', 'Software Testing'],
    practicalProject: 'Write an end-to-end Playwright suite with network interception and trace artifacts in CI.',
  },
  {
    canonical: 'Bug Tracking',
    category: 'Testing & Quality',
    synonyms: ['bug tracking', 'jira', 'defect tracking', 'issue tracking'],
    prerequisites: [],
    practicalProject: 'Document 10 reproducible defect reports with severity triage, network traces, and root-cause summaries.',
  },

  // Soft Skills
  {
    canonical: 'Communication',
    category: 'Soft Skill',
    synonyms: ['communication', 'technical writing', 'presentation skills', 'public speaking', 'documentation'],
    prerequisites: [],
    practicalProject: 'Write a clear architecture README and deliver a 5-minute executive walkthrough of a technical project.',
  },
  {
    canonical: 'Agile',
    category: 'Soft Skill',
    synonyms: ['agile', 'scrum', 'kanban', 'sprint planning'],
    prerequisites: [],
    practicalProject: 'Facilitate a 2-week sprint board with estimated stories, burn-down tracking, and retrospective notes.',
  },
  {
    canonical: 'Stakeholder Management',
    category: 'Soft Skill',
    synonyms: ['stakeholder management', 'client communication', 'cross-functional collaboration'],
    prerequisites: ['Communication'],
    practicalProject: 'Prepare a stakeholder alignment deck balancing engineering trade-offs, timelines, and business ROI.',
  },
  {
    canonical: 'Troubleshooting',
    category: 'Soft Skill',
    synonyms: ['troubleshooting', 'debugging', 'root cause analysis', 'problem solving'],
    prerequisites: [],
    practicalProject: 'Write 3 structured post-mortem RCA briefs isolating latency, network, and configuration bugs.',
  },
  {
    canonical: 'Leadership',
    category: 'Soft Skill',
    synonyms: ['leadership', 'team lead', 'mentoring', 'project management'],
    prerequisites: [],
    practicalProject: 'Coordinate a 4-person hackathon build with milestone ownership, code reviews, and demo delivery.',
  },
  {
    canonical: 'Teamwork',
    category: 'Soft Skill',
    synonyms: ['teamwork', 'collaboration', 'pair programming'],
    prerequisites: [],
    practicalProject: 'Contribute merged pull requests with constructive peer reviews to an open-source repository.',
  },
];

export const TAXONOMY_BY_CANONICAL = new Map<string, TaxonomyEntry>(
  SKILL_TAXONOMY.map((entry) => [entry.canonical.toLowerCase(), entry])
);

export const SYNONYM_TO_ENTRY = new Map<string, TaxonomyEntry>();
for (const entry of SKILL_TAXONOMY) {
  SYNONYM_TO_ENTRY.set(entry.canonical.toLowerCase(), entry);
  for (const syn of entry.synonyms) {
    SYNONYM_TO_ENTRY.set(syn.toLowerCase(), entry);
  }
}

export function normalizeSkillName(raw: string): TaxonomyEntry | null {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  return SYNONYM_TO_ENTRY.get(cleaned) || null;
}

export function getSkillCategory(skillName: string): string {
  const entry = normalizeSkillName(skillName);
  return entry ? entry.category : 'Technical';
}

export function getSkillPrerequisites(skillName: string): string[] {
  const entry = normalizeSkillName(skillName);
  return entry ? entry.prerequisites : [];
}

export function getPracticalProjectForSkill(skillName: string): string {
  const entry = normalizeSkillName(skillName);
  return (
    entry?.practicalProject ||
    `Build a portfolio mini-project applying ${skillName} with clean documentation and tests.`
  );
}
