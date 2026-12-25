import type { NavSection } from './types';

export type CsTrackId =
  | 'software'
  | 'data-ai'
  | 'security'
  | 'cloud-devops'
  | 'database'
  | 'mobile'
  | 'systems-iot'
  | 'networking'
  | 'qa-testing'
  | 'graphics-game'
  | 'product-ux'
  | 'nlp-genai';

export type CsToolTabId =
  | 'base'
  | 'bigo'
  | 'algo'
  | 'json'
  | 'regex'
  | 'jwt'
  | 'sql'
  | 'cron-hash'
  | 'chmod-subnet';

export interface CsCourseTag {
  id: string;
  labelEn: string;
  labelKm: string;
  shortEn: string;
  shortKm: string;
}

export interface CsSkillItem {
  id: string;
  labelEn: string;
  labelKm: string;
}

export interface CsCareerPath {
  id: CsTrackId;
  order: string;
  titleEn: string;
  titleKm: string;
  taglineEn: string;
  taglineKm: string;
  summaryEn: string;
  summaryKm: string;
  demandLevel: 'Very High' | 'High' | 'Growing';
  demandLevelKm: string;
  salaryLocalUsd: string;
  salaryRemoteUsd: string;
  courseIds: string[];
  courseRelevanceEn: string[];
  courseRelevanceKm: string[];
  responsibilitiesEn: string[];
  responsibilitiesKm: string[];
  languages: string[];
  frameworksAndTools: string[];
  interviewTopicsEn: string[];
  interviewTopicsKm: string[];
  portfolioProjectsEn: string[];
  portfolioProjectsKm: string[];
  growthPathEn: string[];
  growthPathKm: string[];
  skills: CsSkillItem[];
  linkedCsTools: CsToolTabId[];
  linkedCyberVerseSections: NavSection[];
}

export interface CsToolMeta {
  id: CsToolTabId;
  titleEn: string;
  titleKm: string;
  shortEn: string;
  shortKm: string;
  descEn: string;
  descKm: string;
  usedByRolesEn: string;
  usedByRolesKm: string;
}

export const CS_COURSES: CsCourseTag[] = [
  { id: 'dsa', labelEn: 'Data Structures & Algorithms', labelKm: 'រចនាសម្ព័ន្ធទិន្នន័យ និងក្បួនដោះស្រាយ', shortEn: 'DSA', shortKm: 'DSA' },
  { id: 'oop', labelEn: 'Object-Oriented Programming', labelKm: 'ការសរសេរកម្មវិធី OOP', shortEn: 'OOP', shortKm: 'OOP' },
  { id: 'web', labelEn: 'Web Engineering & APIs', labelKm: 'វិស្វកម្មវេប និង API', shortEn: 'Web / API', shortKm: 'Web / API' },
  { id: 'db', labelEn: 'Database Systems (SQL/NoSQL)', labelKm: 'ប្រព័ន្ធមូលដ្ឋានទិន្នន័យ (SQL/NoSQL)', shortEn: 'Databases', shortKm: 'Database' },
  { id: 'os', labelEn: 'Operating Systems & Linux', labelKm: 'ប្រព័ន្ធប្រតិបត្តិការ និង Linux', shortEn: 'OS & Linux', shortKm: 'OS / Linux' },
  { id: 'net', labelEn: 'Computer Networks & TCP/IP', labelKm: 'បណ្តាញកុំព្យូទ័រ និង TCP/IP', shortEn: 'Networks', shortKm: 'បណ្តាញ' },
  { id: 'sec', labelEn: 'Cybersecurity & Cryptography', labelKm: 'សន្តិសុខសាយប័រ និងគ្រីបតូ', shortEn: 'Security', shortKm: 'សន្តិសុខ' },
  { id: 'math', labelEn: 'Linear Algebra & Calculus', labelKm: 'ពិជគណិតលីនេអ៊ែរ និងគណិតវិទ្យា', shortEn: 'Linear Algebra', shortKm: 'ពិជគណិត' },
  { id: 'stats', labelEn: 'Probability & Statistics', labelKm: 'ប្រូបាប៊ីលីតេ និងស្ថិតិ', shortEn: 'Probability', shortKm: 'ស្ថិតិ' },
  { id: 'ml', labelEn: 'AI & Machine Learning', labelKm: 'បញ្ញាសិប្បនិម្មិត និង Machine Learning', shortEn: 'AI / ML', shortKm: 'AI / ML' },
  { id: 'arch', labelEn: 'Computer Architecture & C/C++', labelKm: 'ស្ថាបត្យកម្មកុំព្យូទ័រ និង C/C++', shortEn: 'Architecture', shortKm: 'ស្ថាបត្យកម្ម' },
  { id: 'se', labelEn: 'Software Engineering & Testing', labelKm: 'វិស្វកម្មសូហ្វវែរ និងការធ្វើតេស្ត', shortEn: 'Software Eng', shortKm: 'វិស្វកម្ម SW' },
  { id: 'dist', labelEn: 'Distributed Systems & Cloud', labelKm: 'ប្រព័ន្ធចែកចាយ និង Cloud', shortEn: 'Distributed', shortKm: 'Cloud / Dist.' },
  { id: 'hci', labelEn: 'HCI & UI/UX Design', labelKm: 'អន្តរកម្មមនុស្ស-កុំព្យូទ័រ (UI/UX)', shortEn: 'HCI / UX', shortKm: 'UI / UX' },
  { id: 'gfx', labelEn: 'Computer Graphics & Physics', labelKm: 'ក្រាហ្វិកកុំព្យូទ័រ និងរូបវិទ្យា', shortEn: 'Graphics', shortKm: 'ក្រាហ្វិក 3D' },
];

export const CS_TOOLS_CATALOG: CsToolMeta[] = [
  {
    id: 'base',
    titleEn: 'Number Base, Bitwise & IEEE-754',
    titleKm: 'បម្លែងប្រព័ន្ធគោល, Bitwise & IEEE-754',
    shortEn: 'Bin / Hex / Bits',
    shortKm: 'BIN / HEX / Bit',
    descEn: 'Convert Binary, Octal, Decimal, Hex, UTF-8 bytes, 2s complement, bitwise gates, and 32-bit float bits live.',
    descKm: 'បម្លែងលេខ Binary, Octal, Decimal, Hex, តម្លៃ Bitwise និងរចនាសម្ព័ន្ធទសភាគ IEEE-754 32-bit ផ្ទាល់។',
    usedByRolesEn: 'Systems, Embedded, Network & Low-Level Engineers',
    usedByRolesKm: 'វិស្វករប្រព័ន្ធ, Embedded, បណ្តាញ និងកុំព្យូទ័រ',
  },
  {
    id: 'bigo',
    titleEn: 'Big-O Complexity Lab',
    titleKm: 'គណនាភាពស្មុគស្មាញ Big-O',
    shortEn: 'Time & Space',
    shortKm: 'ពេលវេលា & អង្គចងចាំ',
    descEn: 'Compare algorithm growth rates, exact operation counts, runtime estimates, and SVG scaling curves.',
    descKm: 'ប្រៀបធៀបល្បឿនក្បួនដោះស្រាយ ចំនួនប្រតិបត្តិការ និងក្រាហ្វិក Big-O ពិតប្រាកដសម្រាប់ទិន្នន័យធំ។',
    usedByRolesEn: 'Software Engineers, DSA Students & Interview Prep',
    usedByRolesKm: 'វិស្វករសូហ្វវែរ និស្សិត DSA និងត្រៀមសម្ភាសន៍',
  },
  {
    id: 'algo',
    titleEn: 'Sorting & Search Visualizer',
    titleKm: 'ពិសោធន៍ Sorting & Binary Search',
    shortEn: 'Step-by-Step DSA',
    shortKm: 'បង្ហាញជំហាន DSA',
    descEn: 'Step forward, back, or animate Bubble, Selection, Insertion, Merge, Quick Sort & Binary Search with swap counters.',
    descKm: 'មើលដំណើរការជំហានម្តងមួយៗរបស់ Bubble, Selection, Insertion, Merge, Quick Sort និង Binary Search។',
    usedByRolesEn: 'CS Students, Backend Engineers & Technical Interviews',
    usedByRolesKm: 'និស្សិត CS, អ្នកអភិវឌ្ឍ Backend និងត្រៀមប្រឡង',
  },
  {
    id: 'json',
    titleEn: 'JSON Lab & TS Interface Gen',
    titleKm: 'វិភាគ JSON & បង្កើត TypeScript',
    shortEn: 'Format & Types',
    shortKm: 'រៀបចំ & ប្រភេទកូដ',
    descEn: 'Validate, pretty-print, minify, sort keys, inspect depth/size, and generate strict TypeScript interfaces.',
    descKm: 'ផ្ទៀងផ្ទាត់ រៀបចំ Minify រកកំហុស និងបម្លែង JSON ទៅជា TypeScript Interface ដោយស្វ័យប្រវត្តិ។',
    usedByRolesEn: 'Full-Stack, Backend, Mobile, API & QA Engineers',
    usedByRolesKm: 'អ្នកអភិវឌ្ឍ Full-Stack, Backend, Mobile, API និង QA',
  },
  {
    id: 'regex',
    titleEn: 'Regex Tester & Pattern Library',
    titleKm: 'សាកល្បង Regex & គំរូសំខាន់ៗ',
    shortEn: 'Pattern Matching',
    shortKm: 'រកទម្រង់អត្ថបទ',
    descEn: 'Live match highlighter, capture group extractor, ReDoS caution check, and ready production presets.',
    descKm: 'សាកល្បង Regular Expression ផ្ទាល់ បំបែក Capture Groups និងមានគំរូ Email, IPv4, URL, UUID, JWT។',
    usedByRolesEn: 'Data, Security, Backend, QA & DevOps Engineers',
    usedByRolesKm: 'វិស្វករទិន្នន័យ, សន្តិសុខ, Backend, QA និង DevOps',
  },
  {
    id: 'jwt',
    titleEn: 'JWT Token Decoder (Offline)',
    titleKm: 'បកប្រែ JWT Token (ក្នុងម៉ាស៊ីន)',
    shortEn: 'Auth Inspector',
    shortKm: 'ពិនិត្យ Token',
    descEn: 'Decode JWT Header & Payload safely offline, check expiry timestamps, and flag alg:none security risks.',
    descKm: 'បកប្រែ JWT ដោយសុវត្ថិភាពក្នុង Browser ពិនិត្យពេលផុតកំណត់ exp/iat និងព្រមានពីហានិភ័យ alg:none។',
    usedByRolesEn: 'Backend, Cloud Auth, Mobile & Cybersecurity Engineers',
    usedByRolesKm: 'វិស្វករ Backend, Auth, Mobile និងសន្តិសុខសាយប័រ',
  },
  {
    id: 'sql',
    titleEn: 'SQL Sandbox & Query Linter',
    titleKm: 'ពិសោធន៍ SQL & ពិនិត្យកូដ',
    shortEn: 'Live Mini-DBMS',
    shortKm: 'រត់ SQL ផ្ទាល់',
    descEn: 'Run real SELECT/WHERE/GROUP BY/ORDER BY queries in-browser, format SQL, and detect unsafe patterns.',
    descKm: 'រត់ពាក្យបញ្ជា SQL ផ្ទាល់លើតារាងគំរូ រៀបចំទម្រង់កូដ និងរកចំណុចខ្វះខាតដូចជា DELETE គ្មាន WHERE។',
    usedByRolesEn: 'DBAs, Data Engineers, Data Scientists & Backend Devs',
    usedByRolesKm: 'អ្នកគ្រប់គ្រង Database, Data Engineer និង Backend',
  },
  {
    id: 'cron-hash',
    titleEn: 'Cron Scheduler, Base64 & Hash',
    titleKm: 'វិភាគ Cron, Base64 & Hash',
    shortEn: 'DevOps & Crypto',
    shortKm: 'DevOps & គ្រីបតូ',
    descEn: 'Explain 5-field cron schedules with next 5 run times, UTF-8 Base64/URL tools, and Web Crypto SHA-256/512.',
    descKm: 'ពន្យល់កាលវិភាគ Cron ព្រមទាំងម៉ោងរត់ 5 ដងបន្ទាប់ បម្លែង Base64/URL និងបង្កើត SHA-256/SHA-512 ពិត។',
    usedByRolesEn: 'DevOps, SRE, Cloud, Backend & Security Engineers',
    usedByRolesKm: 'វិស្វករ DevOps, SRE, Cloud, Backend និងសន្តិសុខ',
  },
  {
    id: 'chmod-subnet',
    titleEn: 'Linux chmod & IPv4 CIDR Lab',
    titleKm: 'Linux chmod & គណនា Subnet',
    shortEn: 'OS & Networking',
    shortKm: 'Linux & បណ្តាញ',
    descEn: 'Interactive rwx octal/symbolic permissions matrix with risk warnings plus full IPv4 CIDR subnet calculator.',
    descKm: 'តារាងសិទ្ធិឯកសារ Linux rwx/octal និងឧបករណ៍គណនា IPv4 CIDR Subnet, Broadcast, Host Range ពេញលេញ។',
    usedByRolesEn: 'Cloud, Linux SysAdmin, DevOps & Network Engineers',
    usedByRolesKm: 'អ្នកគ្រប់គ្រង Linux, Cloud, DevOps និងវិស្វករបណ្តាញ',
  },
];

export const CS_CAREER_PATHS: CsCareerPath[] = [
  {
    id: 'software',
    order: '01',
    titleEn: 'Software Engineer (Full-Stack / Backend / Frontend)',
    titleKm: 'វិស្វករសូហ្វវែរ (Full-Stack / Backend / Frontend)',
    taglineEn: 'Build web platforms, APIs, business logic, and scalable applications.',
    taglineKm: 'បង្កើតកម្មវិធីវេប API ប្រព័ន្ធគ្រប់គ្រងអាជីវកម្ម និងសេវាកម្មខ្នាតធំ។',
    summaryEn:
      'The most common career path for Computer Science graduates. Software Engineers turn requirements into reliable code across user interfaces, server APIs, databases, and automated tests.',
    summaryKm:
      'ជាជំនាញការងារដែលនិស្សិត Computer Science ចូលធ្វើច្រើនបំផុត។ វិស្វករសូហ្វវែរបំប្លែងតម្រូវការអាជីវកម្មទៅជាកម្មវិធីពិត រាប់ទាំងទំព័រមុខ (Frontend) ម៉ាស៊ីនមេ (Backend API) មូលដ្ឋានទិន្នន័យ និងការធ្វើតេស្ត។',
    demandLevel: 'Very High',
    demandLevelKm: 'តម្រូវការខ្ពស់បំផុត',
    salaryLocalUsd: '$450 – $2,800 / mo',
    salaryRemoteUsd: '$3,500 – $11,000+ / mo',
    courseIds: ['dsa', 'oop', 'web', 'db', 'se'],
    courseRelevanceEn: [
      'DSA drives fast APIs, caching, search, and technical interview success.',
      'OOP & Software Engineering structure maintainable multi-developer codebases.',
      'Web & Databases power authentication, payments, REST/GraphQL APIs, and data persistence.',
    ],
    courseRelevanceKm: [
      'DSA ជួយឱ្យ API លឿន ប្រើអង្គចងចាំតិច និងឆ្លងកាត់ការសម្ភាសន៍ការងារបានល្អ។',
      'OOP និង Software Engineering ជួយរៀបចំកូដឱ្យស្អាត ងាយថែទាំ និងធ្វើការជាក្រុមបានរលូន។',
      'Web និង Database ជាឆ្អឹងខ្នងសម្រាប់ Login ការទូទាត់ប្រាក់ REST/GraphQL API និងរក្សាទិន្នន័យ។',
    ],
    responsibilitiesEn: [
      'Design, write, review, and ship production frontend & backend features.',
      'Build secure REST / GraphQL APIs with authentication, rate limits, and validation.',
      'Model database schemas, optimize slow queries, and manage schema migrations.',
      'Write unit/integration tests and debug production issues via logs and traces.',
      'Collaborate via Git pull requests, Agile sprints, and system design reviews.',
    ],
    responsibilitiesKm: [
      'រចនា សរសេរ ត្រួតពិនិត្យកូដ និងដាក់ឱ្យដំណើរការមុខងារថ្មីៗលើប្រព័ន្ធពិត។',
      'បង្កើត REST ឬ GraphQL API ដែលមានសុវត្ថិភាព រួមទាំងការផ្ទៀងផ្ទាត់សិទ្ធិ និងទិន្នន័យ។',
      'រៀបចំរចនាសម្ព័ន្ធ Database បង្កើនល្បឿន Query និងគ្រប់គ្រងការកែប្រែទិន្នន័យ។',
      'សរសេរតេស្តស្វ័យប្រវត្តិ (Unit/Integration) និងដោះស្រាយបញ្ហា (Bug) តាម Log។',
      'សហការជាក្រុមតាមរយៈ Git Pull Request និងការរចនាប្រព័ន្ធ (System Design)។',
    ],
    languages: ['TypeScript', 'JavaScript', 'Python', 'Java', 'Go', 'C#', 'SQL'],
    frameworksAndTools: ['React', 'Next.js', 'Node.js', 'Spring Boot', 'PostgreSQL', 'Redis', 'Docker', 'Git / GitHub'],
    interviewTopicsEn: ['Arrays, Hash Maps, Trees & Graphs', 'Big-O complexity trade-offs', 'REST API design & Auth (JWT/OAuth)', 'SQL indexing & transactions', 'System design basics (caching, queues)'],
    interviewTopicsKm: ['Arrays, Hash Maps, Trees & Graphs', 'ការវិភាគភាពស្មុគស្មាញ Big-O', 'ការរចនា REST API & JWT/OAuth', 'SQL Indexing & Transactions', 'System Design មូលដ្ឋាន (Cache, Queue)'],
    portfolioProjectsEn: [
      'Multi-tenant Task & Inventory SaaS with JWT auth, PostgreSQL, and role-based access.',
      'Real-time collaborative dashboard using WebSockets with automated tests and CI/CD.',
      'Payment/Order API with idempotency keys, OpenAPI docs, and Docker Compose.',
    ],
    portfolioProjectsKm: [
      'ប្រព័ន្ធគ្រប់គ្រងស្តុក និងកិច្ចការ SaaS មាន Login JWT, PostgreSQL និងបែងចែកសិទ្ធិប្រើប្រាស់។',
      'Dashboard ធ្វើការផ្ទាល់ (Real-time WebSocket) ភ្ជាប់ជាមួយតេស្តស្វ័យប្រវត្តិ។',
      'API គ្រប់គ្រងការបញ្ជាទិញ មានឯកសារ OpenAPI និងដាក់ដំណើរការតាម Docker Compose។',
    ],
    growthPathEn: ['Intern / Junior Dev', 'Mid-Level Software Engineer', 'Senior Engineer', 'Staff / Tech Lead / Architect'],
    growthPathKm: ['Intern / Junior Dev', 'Mid-Level Engineer', 'Senior Engineer', 'Staff / Tech Lead / Architect'],
    skills: [
      { id: 'sw-git', labelEn: 'Git branching, PR reviews & conflict resolution', labelKm: 'ប្រើ Git, Branch, PR និងដោះស្រាយ Conflict' },
      { id: 'sw-api', labelEn: 'REST API design, status codes & validation', labelKm: 'រចនា REST API, HTTP Status & Validation' },
      { id: 'sw-sql', labelEn: 'SQL joins, indexes & ACID transactions', labelKm: 'SQL JOIN, Index និង ACID Transaction' },
      { id: 'sw-dsa', labelEn: 'Core DSA patterns & Big-O optimization', labelKm: 'ក្បួនដោះស្រាយ DSA និងវិភាគ Big-O' },
      { id: 'sw-test', labelEn: 'Automated unit & integration testing', labelKm: 'សរសេរ Unit និង Integration Test' },
    ],
    linkedCsTools: ['bigo', 'algo', 'json', 'jwt', 'sql', 'regex'],
    linkedCyberVerseSections: ['sqli', 'vulnerabilities', 'tls'],
  },
  {
    id: 'data-ai',
    order: '02',
    titleEn: 'Data Scientist & Machine Learning Engineer',
    titleKm: 'អ្នកវិទ្យាសាស្ត្រទិន្នន័យ & វិស្វករ Machine Learning',
    taglineEn: 'Turn messy data into forecasts, recommendations, and trained models.',
    taglineKm: 'វិភាគទិន្នន័យធំៗដើម្បីទស្សន៍ទាយ ណែនាំផលិតផល និងបណ្តុះបណ្តាលម៉ូដែល AI។',
    summaryEn:
      'Combines programming with statistics and linear algebra to clean data, train predictive models, evaluate bias/accuracy, and deploy ML pipelines into production.',
    summaryKm:
      'រួមបញ្ចូលការសរសេរកូដជាមួយស្ថិតិ និងពិជគណិតលីនេអ៊ែរ ដើម្បីសម្អាតទិន្នន័យ បណ្តុះបណ្តាលម៉ូដែលទស្សន៍ទាយ វាស់ភាពត្រឹមត្រូវ និងដាក់ម៉ូដែល AI ឱ្យប្រើប្រាស់ពិតប្រាកដ។',
    demandLevel: 'Very High',
    demandLevelKm: 'តម្រូវការខ្ពស់បំផុត',
    salaryLocalUsd: '$650 – $3,500 / mo',
    salaryRemoteUsd: '$4,500 – $14,000+ / mo',
    courseIds: ['math', 'stats', 'ml', 'db', 'dsa'],
    courseRelevanceEn: [
      'Linear Algebra & Calculus explain matrix ops, embeddings, and gradient descent.',
      'Probability & Statistics govern A/B tests, confidence intervals, and overfitting.',
      'SQL & Python enable feature engineering on millions of real business rows.',
    ],
    courseRelevanceKm: [
      'ពិជគណិតលីនេអ៊ែរ និង Calculus ពន្យល់ពី Matrix, Embeddings និង Gradient Descent។',
      'ប្រូបាប៊ីលីតេ និងស្ថិតិ ជួយវាស់ A/B Testing ភាពជឿជាក់ និងទប់ស្កាត់ Overfitting។',
      'SQL និង Python ជួយទាញ និងកែច្នៃទិន្នន័យរាប់លានជួរសម្រាប់បណ្តុះបណ្តាលម៉ូដែល។',
    ],
    responsibilitiesEn: [
      'Explore, clean, and transform raw transactional or behavioral datasets.',
      'Perform statistical analysis, A/B hypothesis testing, and executive dashboards.',
      'Train, tune, and validate classification, regression, and ranking models.',
      'Monitor deployed model drift, latency, fairness, and business KPI impact.',
      'Package ML inference endpoints via FastAPI, Docker, and scheduled retraining.',
    ],
    responsibilitiesKm: [
      'រុករក សម្អាត និងរៀបចំទិន្នន័យដើមដែលមានកំហុស ឬបាត់តម្លៃ។',
      'វិភាគស្ថិតិ ធ្វើតេស្ត A/B និងបង្កើត Dashboard សម្រាប់អ្នកគ្រប់គ្រង។',
      'បណ្តុះបណ្តាល និងកែតម្រូវម៉ូដែលទស្សន៍ទាយ (Classification/Regression)។',
      'តាមដានភាពធ្លាក់ចុះនៃភាពត្រឹមត្រូវម៉ូដែល (Model Drift) លើប្រព័ន្ធផ្ទាល់។',
      'បង្កើត API សម្រាប់ដាក់ម៉ូដែលឱ្យប្រើប្រាស់ជាមួយ FastAPI និង Docker។',
    ],
    languages: ['Python', 'SQL', 'R', 'C++'],
    frameworksAndTools: ['pandas', 'NumPy', 'scikit-learn', 'PyTorch', 'Jupyter', 'MLflow', 'Apache Spark', 'Power BI'],
    interviewTopicsEn: ['Bias-variance trade-off & regularization', 'Precision/Recall/ROC-AUC metrics', 'SQL window functions & cohort queries', 'Probability (Bayes theorem, distributions)', 'Feature leakage & cross-validation'],
    interviewTopicsKm: ['Bias-Variance & Regularization', 'រង្វាស់ Precision, Recall, F1, ROC-AUC', 'SQL Window Functions & Aggregation', 'ប្រូបាប៊ីលីតេ (Bayes Theorem)', 'Feature Leakage & Cross-Validation'],
    portfolioProjectsEn: [
      'Customer churn prediction model with SHAP explainability & FastAPI endpoint.',
      'Sales forecasting dashboard combining SQL ETL, time-series ARIMA/Prophet, and charts.',
      'Fraud/anomaly detection notebook comparing Isolation Forest vs. XGBoost.',
    ],
    portfolioProjectsKm: [
      'ម៉ូដែលទស្សន៍ទាយអតិថិជនបោះបង់សេវា (Churn) រួមជាមួយការពន្យល់ SHAP និង API។',
      'ប្រព័ន្ធព្យាករណ៍ការលក់ប្រចាំខែដោយប្រើ SQL ETL និង Time-Series។',
      'ប្រព័ន្ធចាប់សញ្ញាប្រតិបត្តិការខុសប្រក្រតី (Fraud Detection) ដោយ XGBoost។',
    ],
    growthPathEn: ['Data Analyst', 'Junior Data Scientist / ML Eng', 'Senior ML Engineer', 'Principal AI Scientist / Head of Data'],
    growthPathKm: ['Data Analyst', 'Junior Data Scientist / ML Eng', 'Senior ML Engineer', 'Principal AI Scientist / Head of Data'],
    skills: [
      { id: 'ds-sql', labelEn: 'SQL aggregations, JOINs & window functions', labelKm: 'SQL JOIN, Group By & Window Functions' },
      { id: 'ds-py', labelEn: 'Data cleaning with pandas & NumPy', labelKm: 'សម្អាតទិន្នន័យដោយ pandas & NumPy' },
      { id: 'ds-stats', labelEn: 'Hypothesis testing, p-values & A/B testing', labelKm: 'ការធ្វើតេស្តសម្មតិកម្ម និង A/B Testing' },
      { id: 'ds-ml', labelEn: 'Cross-validation, metrics & preventing leakage', labelKm: 'Cross-Validation និងការវាស់ភាពត្រឹមត្រូវ' },
      { id: 'ds-deploy', labelEn: 'Serving models behind an API container', labelKm: 'ដាក់ម៉ូដែល AI ដំណើរការជា API' },
    ],
    linkedCsTools: ['sql', 'json', 'regex', 'bigo'],
    linkedCyberVerseSections: ['aegis', 'reports'],
  },
  {
    id: 'nlp-genai',
    order: '03',
    titleEn: 'AI / NLP & Generative AI Engineer',
    titleKm: 'វិស្វករ AI, NLP & Generative AI',
    taglineEn: 'Build LLM applications, RAG search, evaluation harnesses, and AI guardrails.',
    taglineKm: 'បង្កើតកម្មវិធី LLM, ប្រព័ន្ធស្វែងរក RAG, ការវាយតម្លៃ AI និងការការពារ Prompt Injection។',
    summaryEn:
      'Focuses on integrating foundation models into real products safely—retrieval-augmented generation (RAG), vector databases, structured outputs, latency/cost optimization, and safety testing.',
    summaryKm:
      'ផ្តោតលើការនាំយកម៉ូដែល AI ធំៗ (LLMs) មកដាក់ក្នុងផលិតផលពិតប្រាកដប្រកបដោយសុវត្ថិភាព រួមមាន RAG, Vector Database, Structured JSON Output, កាត់បន្ថយចំណាយ និងការពារការវាយប្រហារ។',
    demandLevel: 'Very High',
    demandLevelKm: 'តម្រូវការខ្ពស់បំផុត',
    salaryLocalUsd: '$800 – $4,000 / mo',
    salaryRemoteUsd: '$5,000 – $15,000+ / mo',
    courseIds: ['ml', 'math', 'web', 'sec', 'dsa'],
    courseRelevanceEn: [
      'Deep Learning & Linear Algebra explain embeddings, cosine similarity, and transformers.',
      'Web APIs & Security prevent prompt injection, data leaks, and excessive token spend.',
      'DSA optimizes chunking, hybrid keyword+vector retrieval, and caching.',
    ],
    courseRelevanceKm: [
      'Deep Learning និងពិជគណិត ពន្យល់ពី Embeddings, Similarity និង Transformers។',
      'Web API និង Security ជួយការពារ Prompt Injection និងការបែកធ្លាយទិន្នន័យសម្ងាត់។',
      'DSA ជួយបង្កើនល្បឿនការកាត់ឯកសារ (Chunking) និង Hybrid Search។',
    ],
    responsibilitiesEn: [
      'Architect RAG pipelines with document chunking, embeddings, and re-ranking.',
      'Enforce strict JSON schemas, tool/function calling, and grounded citations.',
      'Build automated evaluation suites measuring hallucination, accuracy, and latency.',
      'Implement prompt-injection firewalls, PII redaction, and fallback routing.',
      'Track token budgets, semantic caching, and model selection trade-offs.',
    ],
    responsibilitiesKm: [
      'រៀបចំប្រព័ន្ធ RAG ចាប់ពីការកាត់ឯកសារ Embeddings រហូតដល់ការតម្រៀបចម្លើយ។',
      'ធានាថា AI ឆ្លើយជាទម្រង់ JSON ត្រឹមត្រូវ មានប្រភពយោងច្បាស់លាស់។',
      'បង្កើតតេស្តវាយតម្លៃដោយស្វ័យប្រវត្តិលើភាពត្រឹមត្រូវ និងល្បឿនឆ្លើយតប។',
      'បន្ថែមប្រព័ន្ធការពារ Prompt Injection និងលាក់ទិន្នន័យផ្ទាល់ខ្លួន (PII)។',
      'គ្រប់គ្រងចំណាយ Token និងប្រើ Cache ដើម្បីកាត់បន្ថយថ្លៃដើម។',
    ],
    languages: ['Python', 'TypeScript', 'SQL'],
    frameworksAndTools: ['Vector DB (pgvector/Qdrant)', 'PyTorch', 'Transformers', 'OpenTelemetry', 'FastAPI', 'Docker'],
    interviewTopicsEn: ['Vector similarity & RAG failure modes', 'Context windows, chunking & reranking', 'Structured outputs & tool-calling safety', 'Evaluating LLMs vs unit tests', 'Prompt injection & jailbreak mitigation'],
    interviewTopicsKm: ['Vector Similarity & ចំណុចខ្សោយ RAG', 'Context Window, Chunking & Reranking', 'Structured Output & Tool Calling', 'វិធីវាយតម្លៃគុណភាពចម្លើយ LLM', 'ការការពារ Prompt Injection'],
    portfolioProjectsEn: [
      'Khmer/English university handbook RAG assistant with cited sources and eval benchmark.',
      'Prompt-injection red-team harness comparing guardrails against OWASP LLM Top 10.',
      'Document extraction API outputting validated JSON schemas with cost telemetry.',
    ],
    portfolioProjectsKm: [
      'ប្រព័ន្ធស្វែងរកសៀវភៅណែនាំភាសាខ្មែរ/អង់គ្លេស (RAG) មានបញ្ជាក់ប្រភពយោង។',
      'ឧបករណ៍សាកល្បងការពារ Prompt Injection តាមស្តង់ដារ OWASP LLM Top 10។',
      'API ស្រង់ទិន្នន័យពីឯកសារចេញជា JSON ត្រឹមត្រូវ មានតាមដានតម្លៃ Token។',
    ],
    growthPathEn: ['AI Application Engineer', 'LLM / Applied AI Engineer', 'Senior AI Systems Architect', 'Head of AI Engineering'],
    growthPathKm: ['AI Application Engineer', 'LLM / Applied AI Engineer', 'Senior AI Systems Architect', 'Head of AI Engineering'],
    skills: [
      { id: 'ai-rag', labelEn: 'Chunking, embeddings & hybrid retrieval (RAG)', labelKm: 'Chunking, Embeddings & Hybrid Search' },
      { id: 'ai-json', labelEn: 'Strict JSON schema & function-calling contracts', labelKm: 'កំណត់ JSON Schema & Function Calling' },
      { id: 'ai-eval', labelEn: 'Building repeatable accuracy & latency evals', labelKm: 'បង្កើតតេស្តវាស់គុណភាពចម្លើយ AI' },
      { id: 'ai-sec', labelEn: 'Defending against OWASP LLM prompt injection', labelKm: 'ការពារ Prompt Injection (OWASP LLM)' },
      { id: 'ai-cost', labelEn: 'Caching, routing & token cost budgeting', labelKm: 'ប្រើ Cache និងគ្រប់គ្រងចំណាយ Token' },
    ],
    linkedCsTools: ['json', 'regex', 'jwt', 'bigo'],
    linkedCyberVerseSections: ['aegis', 'sqli'],
  },
  {
    id: 'security',
    order: '04',
    titleEn: 'Cybersecurity Engineer & SOC Analyst',
    titleKm: 'វិស្វករសន្តិសុខសាយប័រ & អ្នកវិភាគ SOC',
    taglineEn: 'Defend networks, apps, clouds, and endpoints from real attackers.',
    taglineKm: 'ការពារបណ្តាញ កម្មវិធី Cloud និងកុំព្យូទ័រពីការវាយប្រហារតាមអ៊ីនធឺណិត។',
    summaryEn:
      'Monitors alerts, investigates breaches, runs vulnerability assessments, hardens servers/TLS/firewalls, and builds defensive automation. Directly connects with every security lab inside CyberVerse.',
    summaryKm:
      'តាមដានការជូនដំណឹង ស៊ើបអង្កេតការជ្រៀតចូល ស្កេនចំណុចខ្សោយ រឹតបន្តឹងសុវត្ថិភាព Server/TLS/Firewall និងបង្កើតប្រព័ន្ធការពារស្វ័យប្រវត្តិ។ ភ្ជាប់ផ្ទាល់ជាមួយឧបករណ៍ទាំងអស់ក្នុង CyberVerse។',
    demandLevel: 'Very High',
    demandLevelKm: 'តម្រូវការខ្ពស់បំផុត',
    salaryLocalUsd: '$600 – $3,200 / mo',
    salaryRemoteUsd: '$4,000 – $12,500+ / mo',
    courseIds: ['sec', 'net', 'os', 'web', 'arch'],
    courseRelevanceEn: [
      'Networks & TCP/IP let you read packet captures, firewall rules, and DNS anomalies.',
      'OS & Linux internals reveal malware persistence, privilege escalation, and chmod risks.',
      'Cryptography explains TLS, password hashing (Argon2/bcrypt), JWT signing, and PKI.',
    ],
    courseRelevanceKm: [
      'បណ្តាញ និង TCP/IP ជួយអាន Packets, ច្បាប់ Firewall និងភាពមិនប្រក្រតី DNS។',
      'OS និង Linux ជួយរកមេរោគលាក់ខ្លួន ការលួចដំឡើងសិទ្ធិ និងកំហុស chmod។',
      'គ្រីបតូ ពន្យល់ពី TLS/HTTPS, ការអ៊ិនគ្រីបពាក្យសម្ងាត់ JWT និង PKI។',
    ],
    responsibilitiesEn: [
      'Triage SIEM/WAF/EDR alerts and lead incident containment checklists.',
      'Audit web apps & APIs for OWASP Top 10 (SQLi, XSS, SSRF, broken auth).',
      'Verify TLS certificates, CSP/HSTS headers, open firewall ports, and CVEs.',
      'Analyze suspicious files (SHA-256 hashes, entropy), logs, and phishing headers.',
      'Automate remediation playbooks and write executive risk reports.',
    ],
    responsibilitiesKm: [
      'វិភាគការជូនដំណឹង SIEM/WAF/EDR និងទប់ស្កាត់ឧប្បត្តិហេតុតាមជំហាន SLA។',
      'ត្រួតពិនិត្យសុវត្ថិភាព Web/API តាមស្តង់ដារ OWASP Top 10 (SQLi, XSS, Auth)។',
      'ឆែកវិញ្ញាបនបត្រ HTTPS/TLS, Security Headers, ច្រកបើក និង CVE។',
      'វិភាគឯកសារគួរឱ្យសង្ស័យ (SHA-256) កំណត់ហេតុ Log និងអ៊ីមែលបន្លំ (Phishing)។',
      'រៀបចំរបាយការណ៍វាយតម្លៃហានិភ័យជូនថ្នាក់ដឹកនាំ។',
    ],
    languages: ['Python', 'Bash / PowerShell', 'SQL', 'Go', 'C'],
    frameworksAndTools: ['Wireshark', 'Nmap', 'Burp Suite', 'SIEM (Wazuh/Splunk)', 'Cloudflare WAF', 'CyberVerse SOC'],
    interviewTopicsEn: ['OWASP Top 10 root causes & fixes', 'TLS handshake & HTTPS vs HTTP', 'Incident response lifecycle (NIST)', 'Linux permissions & log forensics', 'CIA triad, least privilege & zero trust'],
    interviewTopicsKm: ['OWASP Top 10 និងវិធីការពារ', 'ដំណើរការ TLS Handshake & HTTPS', 'វដ្តដោះស្រាយឧប្បត្តិហេតុ NIST', 'សិទ្ធិ Linux & ការវិភាគ Log', 'គោលការណ៍ CIA Triad & Zero Trust'],
    portfolioProjectsEn: [
      'Home lab SOC with Wazuh/Nginx logs, brute-force detection rules, and PDF report.',
      'Vulnerable vs. hardened web API comparison fixing SQLi, CORS, and JWT flaws.',
      'Automated domain audit script checking DNS SPF/DMARC, TLS grade, and headers.',
    ],
    portfolioProjectsKm: [
      'បន្ទប់ពិសោធន៍ SOC ផ្ទាល់ខ្លួនជាមួយ Wazuh/Nginx logs និងច្បាប់ចាប់ Brute-Force។',
      'គម្រោងប្រៀបធៀប API ងាយរងគ្រោះ និង API រឹងមាំ (កែ SQLi, CORS, JWT)។',
      'Script ស្វ័យប្រវត្តិឆែក DNS SPF/DMARC, TLS Grade និង Security Headers។',
    ],
    growthPathEn: ['SOC Analyst L1', 'SOC Analyst L2 / SecOps', 'Security Engineer / Pentester', 'Principal Security Architect / CISO'],
    growthPathKm: ['SOC Analyst L1', 'SOC Analyst L2 / SecOps', 'Security Engineer / Pentester', 'Principal Security Architect / CISO'],
    skills: [
      { id: 'sec-owasp', labelEn: 'Explaining & fixing OWASP Top 10 risks', labelKm: 'យល់ និងកែតម្រូវហានិភ័យ OWASP Top 10' },
      { id: 'sec-net', labelEn: 'TCP/IP, DNS, TLS & firewall port auditing', labelKm: 'TCP/IP, DNS, TLS និងសវនកម្ម Firewall' },
      { id: 'sec-linux', labelEn: 'Linux chmod, logs, processes & hardening', labelKm: 'Linux chmod, Log, Process & Hardening' },
      { id: 'sec-crypto', labelEn: 'Hashing, encryption, JWT & cert inspection', labelKm: 'Hash, Encryption, JWT និងវិញ្ញាបនបត្រ' },
      { id: 'sec-ir', labelEn: 'Structured incident triage & PDF reporting', labelKm: 'ដោះស្រាយឧប្បត្តិហេតុ និងសរសេររបាយការណ៍' },
    ],
    linkedCsTools: ['jwt', 'cron-hash', 'chmod-subnet', 'regex', 'sql', 'base'],
    linkedCyberVerseSections: ['aegis', 'threats', 'endpoint', 'tls', 'vulnerabilities', 'sqli', 'network'],
  },
  {
    id: 'cloud-devops',
    order: '05',
    titleEn: 'Cloud, DevOps & SRE Engineer',
    titleKm: 'វិស្វករ Cloud, DevOps & SRE',
    taglineEn: 'Automate deployments, containers, monitoring, uptime, and cloud infra.',
    taglineKm: 'រៀបចំប្រព័ន្ធដាក់ដំណើរការស្វ័យប្រវត្តិ Container, Cloud និងរក្សាស្ថិរភាព 99.99%។',
    summaryEn:
      'Bridges software development and operations so teams deploy safely dozens of times per day with zero downtime, automated backups, IaC, and observability.',
    summaryKm:
      'តភ្ជាប់រវាងក្រុមសរសេរកូដ និងប្រតិបត្តិការ Server ដើម្បីឱ្យក្រុមអាច Update កម្មវិធីបានរហ័ស មានសុវត្ថិភាព ប្រព័ន្ធ Backup ស្វ័យប្រវត្តិ និងមិនដាច់សេវាកម្ម។',
    demandLevel: 'High',
    demandLevelKm: 'តម្រូវការខ្ពស់',
    salaryLocalUsd: '$700 – $3,400 / mo',
    salaryRemoteUsd: '$4,200 – $12,000+ / mo',
    courseIds: ['os', 'dist', 'net', 'se', 'sec'],
    courseRelevanceEn: [
      'Operating Systems & Linux teach systemd, cgroups, permissions, and shell scripting.',
      'Distributed Systems & Networks explain load balancers, DNS, VPC subnets, and failover.',
      'Software Engineering drives CI/CD testing, rollback safety, and release pipelines.',
    ],
    courseRelevanceKm: [
      'OS និង Linux បង្រៀនពី systemd, permissions, process និង shell scripting។',
      'Distributed Systems & Networks ពន្យល់ពី Load Balancer, DNS, VPC Subnet និង Failover។',
      'Software Engineering ជួយរៀបចំ CI/CD, តេស្តស្វ័យប្រវត្តិ និង Rollback សុវត្ថិភាព។',
    ],
    responsibilitiesEn: [
      'Build CI/CD pipelines (lint, test, container build, staged deploy, rollback).',
      'Manage Linux servers, Docker/Kubernetes clusters, and Infrastructure as Code.',
      'Design VPC networks, reverse proxies (Nginx/Cloudflare), TLS, and secrets.',
      'Configure metrics, alerts, SLO error budgets, and disaster recovery backups.',
      'Optimize cloud spending across compute, storage, and egress bandwidth.',
    ],
    responsibilitiesKm: [
      'បង្កើត CI/CD Pipeline សម្រាប់តេស្ត Build និង Deploy ដោយស្វ័យប្រវត្តិ។',
      'គ្រប់គ្រងម៉ាស៊ីនមេ Linux, Docker/Kubernetes និង Infrastructure as Code (Terraform)។',
      'រៀបចំបណ្តាញ VPC, Reverse Proxy (Nginx/Cloudflare), TLS និង Secrets។',
      'ដំឡើងប្រព័ន្ធតាមដាន CPU/RAM/Error Logs និងប្រព័ន្ធ Backup សង្គ្រោះ។',
      'កាត់បន្ថយចំណាយសេវា Cloud និងបង្កើនប្រសិទ្ធភាពធនធាន។',
    ],
    languages: ['Bash', 'Python', 'Go', 'YAML / HCL', 'SQL'],
    frameworksAndTools: ['Linux', 'Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'Nginx', 'AWS / GCP', 'Prometheus / Grafana'],
    interviewTopicsEn: ['Linux troubleshooting (CPU, RAM, disk, ports)', 'Docker layers & Kubernetes pods/services', 'CI/CD blue-green & canary deploys', 'CIDR subnetting, DNS & reverse proxies', 'Cron jobs, SLIs/SLOs & postmortems'],
    interviewTopicsKm: ['ដោះស្រាយបញ្ហា Linux (CPU, RAM, Disk, Ports)', 'Docker & Kubernetes Pods/Services', 'CI/CD Blue-Green / Canary Deploy', 'CIDR Subnet, DNS & Reverse Proxy', 'Cron Jobs, SLI/SLO & Postmortem'],
    portfolioProjectsEn: [
      'Production-ready Docker + Nginx + TLS + GitHub Actions auto-deploy repo.',
      'Terraform module provisioning VPC subnets, firewall rules, and private database.',
      'Automated backup cron script with SHA-256 verification and restore drill log.',
    ],
    portfolioProjectsKm: [
      'គម្រោង Docker + Nginx + HTTPS + GitHub Actions ដាក់ដំណើរការស្វ័យប្រវត្តិ។',
      'កូដ Terraform បង្កើត VPC, Subnet, Firewall និង Database សុវត្ថិភាព។',
      'Script Backup ស្វ័យប្រវត្តិប្រើ Cron និងផ្ទៀងផ្ទាត់ SHA-256 ពេល Restore។',
    ],
    growthPathEn: ['Linux SysAdmin / Junior Ops', 'DevOps Engineer', 'Senior SRE / Cloud Architect', 'Platform Engineering Lead'],
    growthPathKm: ['Linux SysAdmin / Junior Ops', 'DevOps Engineer', 'Senior SRE / Cloud Architect', 'Platform Engineering Lead'],
    skills: [
      { id: 'do-linux', labelEn: 'systemd, chmod, SSH & bash scripting', labelKm: 'systemd, chmod, SSH & Bash Scripting' },
      { id: 'do-docker', labelEn: 'Dockerfile optimization & Docker Compose', labelKm: 'បង្កើត Dockerfile & Docker Compose' },
      { id: 'do-cicd', labelEn: 'Automated lint/test/deploy CI/CD pipeline', labelKm: 'រៀបចំ CI/CD ស្វ័យប្រវត្តិ' },
      { id: 'do-net', labelEn: 'IPv4 CIDR, DNS records & Nginx TLS proxy', labelKm: 'IPv4 CIDR, DNS & Nginx TLS Proxy' },
      { id: 'do-cron', labelEn: 'Scheduled cron jobs, monitoring & backups', labelKm: 'Cron Jobs, Monitoring & Backup' },
    ],
    linkedCsTools: ['chmod-subnet', 'cron-hash', 'regex', 'json', 'jwt'],
    linkedCyberVerseSections: ['packager', 'tls', 'network', 'alerts'],
  },
  {
    id: 'database',
    order: '06',
    titleEn: 'Database Administrator & Data Engineer',
    titleKm: 'អ្នកគ្រប់គ្រង Database & វិស្វករទិន្នន័យ',
    taglineEn: 'Design reliable schemas, ETL pipelines, backups, and high-speed queries.',
    taglineKm: 'រចនា Database ស្ថិរភាព បំពង់ទិន្នន័យ ETL, Backup និងបង្កើនល្បឿន Query។',
    summaryEn:
      'Keeps critical organizational data accurate, fast, backed up, and available—building warehouses and reliable batch/streaming ETL pipelines that feed analytics and AI.',
    summaryKm:
      'ថែរក្សាទិន្នន័យសំខាន់ៗរបស់ស្ថាប័នឱ្យត្រឹមត្រូវ លឿន មានសុវត្ថិភាព និងមិនបាត់បង់ ព្រមទាំងបង្កើតបំពង់ផ្ទេរទិន្នន័យ (ETL) សម្រាប់ប្រព័ន្ធរបាយការណ៍ និង AI។',
    demandLevel: 'High',
    demandLevelKm: 'តម្រូវការខ្ពស់',
    salaryLocalUsd: '$600 – $2,900 / mo',
    salaryRemoteUsd: '$3,800 – $11,500+ / mo',
    courseIds: ['db', 'dist', 'dsa', 'os', 'se'],
    courseRelevanceEn: [
      'DBMS teaches normalization, relational algebra, B-Tree indexes, and ACID isolation.',
      'DSA explains hash joins, query plans, and distributed partitioning.',
      'OS & Networking govern disk I/O, replication lag, and encrypted backups.',
    ],
    courseRelevanceKm: [
      'DBMS បង្រៀនពី Normalization, B-Tree Indexes និង ACID Transactions។',
      'DSA ពន្យល់ពី Hash Joins, Query Execution Plan និង Partitioning។',
      'OS និងបណ្តាញ គ្រប់គ្រង Disk I/O, Replication និង Backup អ៊ិនគ្រីប។',
    ],
    responsibilitiesEn: [
      'Design normalized OLTP schemas and star-schema analytics warehouses.',
      'Tune slow SQL queries using EXPLAIN ANALYZE and composite indexes.',
      'Build resilient ETL/ELT data pipelines with retries and quality checks.',
      'Manage automated backups, point-in-time recovery, and least-privilege roles.',
      'Prevent duplicate records, schema drift, and unsafe production migrations.',
    ],
    responsibilitiesKm: [
      'រចនាតារាងទិន្នន័យ OLTP និង Data Warehouse សម្រាប់វិភាគ។',
      'បង្កើនល្បឿន SQL យឺតៗតាមរយៈ EXPLAIN ANALYZE និង Indexes។',
      'បង្កើត ETL/ELT Pipelines ដែលរឹងមាំ មានពិនិត្យគុណភាពទិន្នន័យ។',
      'គ្រប់គ្រង Backup ស្វ័យប្រវត្តិ និងស្តារទិន្នន័យ (Point-in-Time Recovery)។',
      'បង្កើនសុវត្ថិភាពសិទ្ធិអ្នកប្រើប្រាស់ និងការពារទិន្នន័យស្ទួន។',
    ],
    languages: ['SQL', 'Python', 'PL/pgSQL', 'Bash'],
    frameworksAndTools: ['PostgreSQL', 'MySQL', 'Redis', 'MongoDB', 'dbt', 'Apache Airflow', 'BigQuery', 'Kafka'],
    interviewTopicsEn: ['Normalization (1NF–3NF) vs denormalization', 'Clustered vs composite indexes', 'Transaction isolation levels & deadlocks', 'ETL vs ELT & idempotency', 'Backup RPO / RTO recovery targets'],
    interviewTopicsKm: ['Normalization (1NF-3NF) & Denormalization', 'ការប្រើប្រាស់ B-Tree & Composite Indexes', 'Isolation Levels & ដោះស្រាយ Deadlocks', 'ETL vs ELT & ភាពមិនស្ទួនទិន្នន័យ', 'គោលដៅស្តារ Backup RPO / RTO'],
    portfolioProjectsEn: [
      'University/Banking SQL schema with constraints, audit triggers, and query benchmarks.',
      'Scheduled Python + dbt ETL pipeline transforming raw CSV/JSON into warehouse tables.',
      'Automated PostgreSQL backup/restore drill verifying checksums.',
    ],
    portfolioProjectsKm: [
      'រចនា Database ធនាគារ ឬសាកលវិទ្យាល័យ មាន Index, Triggers និងតេស្តល្បឿន Query។',
      'បំពង់ទិន្នន័យ Python + dbt បំប្លែង CSV/JSON ទៅជា Warehouse Tables។',
      'ប្រព័ន្ធ Backup/Restore PostgreSQL ផ្ទៀងផ្ទាត់ដោយ SHA-256។',
    ],
    growthPathEn: ['Junior DBA / ETL Dev', 'Data Engineer / DBA', 'Senior Data Architect', 'Principal Data Platform Lead'],
    growthPathKm: ['Junior DBA / ETL Dev', 'Data Engineer / DBA', 'Senior Data Architect', 'Principal Data Platform Lead'],
    skills: [
      { id: 'db-norm', labelEn: 'Schema normalization & foreign keys', labelKm: 'Normalization & Foreign Keys' },
      { id: 'db-idx', labelEn: 'Reading EXPLAIN plans & adding indexes', labelKm: 'អាន EXPLAIN Plan និងបន្ថែម Index' },
      { id: 'db-acid', labelEn: 'Transactions, locks & safe migrations', labelKm: 'Transactions, Locks & Migration សុវត្ថិភាព' },
      { id: 'db-etl', labelEn: 'Idempotent batch ETL & JSON flattening', labelKm: 'បង្កើត ETL & បំប្លែង JSON' },
      { id: 'db-bak', labelEn: 'Backup schedules & tested restore drills', labelKm: 'កាលវិភាគ Backup និងសាកល្បង Restore' },
    ],
    linkedCsTools: ['sql', 'json', 'cron-hash', 'bigo'],
    linkedCyberVerseSections: ['sqli', 'reports'],
  },
  {
    id: 'mobile',
    order: '07',
    titleEn: 'Mobile App Developer (iOS / Android)',
    titleKm: 'អ្នកអភិវឌ្ឍកម្មវិធីទូរស័ព្ទ (iOS / Android)',
    taglineEn: 'Ship responsive, offline-capable apps for billions of phones and tablets.',
    taglineKm: 'បង្កើតកម្មវិធី iOS, Android និង Flutter/React Native លឿន ស្អាត និងប្រើបានពេលគ្មានអ៊ីនធឺណិត។',
    summaryEn:
      'Designs touch-first mobile experiences handling offline caching, push notifications, biometrics, camera/QR APIs, battery efficiency, and app store security rules.',
    summaryKm:
      'បង្កើតកម្មវិធីទូរស័ព្ទដែលឆ្លើយតបរហ័ស រក្សាទិន្នន័យ Offline ប្រើស្កេនក្រយៅដៃ កាមេរ៉ា QR ការជូនដំណឹង និងសុវត្ថិភាពលើ App Store / Google Play។',
    demandLevel: 'High',
    demandLevelKm: 'តម្រូវការខ្ពស់',
    salaryLocalUsd: '$500 – $2,700 / mo',
    salaryRemoteUsd: '$3,500 – $11,000+ / mo',
    courseIds: ['oop', 'hci', 'web', 'db', 'sec'],
    courseRelevanceEn: [
      'OOP & Architecture patterns (MVVM/Clean) keep screens decoupled from state.',
      'HCI ensures reachable thumb navigation, accessibility, and fast perceived load.',
      'Networking & Security protect offline storage, OAuth tokens, and API calls.',
    ],
    courseRelevanceKm: [
      'OOP និង MVVM/Clean Architecture រក្សាកូដកម្មវិធីឱ្យស្អាត និងងាយពង្រីក។',
      'HCI ជួយឱ្យប៊ូតុងងាយចុចលើអេក្រង់តូច និងមានលំដាប់ច្បាស់លាស់។',
      'បណ្តាញ និងសន្តិសុខ ការពារ Token សម្ងាត់ និងការផ្ទុកទិន្នន័យ Offline។',
    ],
    responsibilitiesEn: [
      'Build native Swift/Kotlin or cross-platform Flutter/React Native screens.',
      'Manage offline-first local storage, sync queues, and flaky mobile networks.',
      'Integrate REST/GraphQL APIs, OAuth login, push notifications, and biometrics.',
      'Profile frame drops (60/120fps), memory leaks, APK/IPA size, and battery use.',
      'Handle App Store / Play Store signing, beta testing, and crash telemetry.',
    ],
    responsibilitiesKm: [
      'អភិវឌ្ឍអេក្រង់ Native (Swift/Kotlin) ឬ Cross-Platform (Flutter/React Native)។',
      'រៀបចំទិន្នន័យ Offline-First និង Sync ពេលភ្ជាប់អ៊ីនធឺណិតវិញ។',
      'ភ្ជាប់ API, Login OAuth, ការជូនដំណឹង Push និងជីវមាត្រ (FaceID/Fingerprint)។',
      'បង្កើនល្បឿន 60fps កាត់បន្ថយទំហំ App និងសន្សំសំចៃថ្មទូរស័ព្ទ។',
      'ដាក់ផ្សាយ និងថែទាំលើ App Store និង Google Play Store។',
    ],
    languages: ['Dart', 'Kotlin', 'Swift', 'TypeScript'],
    frameworksAndTools: ['Flutter', 'React Native', 'SwiftUI', 'Jetpack Compose', 'SQLite', 'Firebase', 'Xcode / Android Studio'],
    interviewTopicsEn: ['App lifecycle & state management', 'Offline sync & caching strategies', 'Keychain/Keystore secure token storage', 'Memory leaks & list virtualization', 'REST pagination & retry backoff'],
    interviewTopicsKm: ['App Lifecycle & State Management', 'យុទ្ធសាស្ត្រ Offline Sync & Cache', 'ផ្ទុក Token សម្ងាត់ក្នុង Keychain/Keystore', 'បញ្ហា Memory Leak & List Performance', 'REST Pagination & Retry'],
    portfolioProjectsEn: [
      'KHQR/Expense tracker app with offline SQLite sync and exportable CSV reports.',
      'Student timetable & GPA planner PWA/Flutter app with local notifications.',
      'Field QR scanner & inventory lookup app handling poor 3G connections.',
    ],
    portfolioProjectsKm: [
      'កម្មវិធីកត់ត្រាចំណាយ KHQR ប្រើបាន Offline ជាមួយ SQLite និងទាញ CSV។',
      'កម្មវិធីកាលវិភាគសិក្សា និងគណនា GPA មានការជូនដំណឹង។',
      'កម្មវិធីស្កេន QR និងគ្រប់គ្រងស្តុកដែលដំណើរការបានទោះអ៊ីនធឺណិតយឺត។',
    ],
    growthPathEn: ['Junior Mobile Dev', 'Mobile Engineer', 'Senior Mobile Engineer', 'Mobile Architect / Tech Lead'],
    growthPathKm: ['Junior Mobile Dev', 'Mobile Engineer', 'Senior Mobile Engineer', 'Mobile Architect / Tech Lead'],
    skills: [
      { id: 'mb-ui', labelEn: 'Responsive layouts, dark mode & 60fps lists', labelKm: 'ប្លង់ Responsive, Dark Mode & 60fps' },
      { id: 'mb-state', labelEn: 'State management & clean MVVM separation', labelKm: 'State Management & MVVM' },
      { id: 'mb-api', labelEn: 'JWT auth, refresh tokens & error states', labelKm: 'JWT Auth, Refresh Token & Error Handling' },
      { id: 'mb-store', labelEn: 'Offline SQLite cache & conflict handling', labelKm: 'Offline SQLite Cache & Sync' },
      { id: 'mb-sec', labelEn: 'Secure storage & Play/App Store compliance', labelKm: 'Secure Storage & ការដាក់លើ Store' },
    ],
    linkedCsTools: ['json', 'jwt', 'regex', 'cron-hash'],
    linkedCyberVerseSections: ['mobile', 'packager'],
  },
  {
    id: 'systems-iot',
    order: '08',
    titleEn: 'Systems, Embedded & IoT Engineer',
    titleKm: 'វិស្វករប្រព័ន្ធ, Embedded & IoT',
    taglineEn: 'Program microcontrollers, OS drivers, firmware, robotics, and edge devices.',
    taglineKm: 'សរសេរកូដ Firmware, ឧបករណ៍វៃឆ្លាត IoT, មនុស្សយន្ត និងកម្មវិធីកម្រិតទាប C/C++/Rust។',
    summaryEn:
      'Works directly next to hardware where every byte of RAM and millisecond counts—building firmware, sensors, smart agriculture/factory IoT, OS kernels, and high-performance engines.',
    summaryKm:
      'ធ្វើការផ្ទាល់ជាមួយ Hardware ដែលទាមទារប្រសិទ្ធភាពអង្គចងចាំ និងល្បឿនខ្ពស់ ដូចជា Firmware, ឧបករណ៍ចាប់សញ្ញា IoT កសិកម្មវៃឆ្លាត ម៉ាស៊ីនរោងចក្រ និង OS Drivers។',
    demandLevel: 'Growing',
    demandLevelKm: 'កំពុងរីកចម្រើនខ្លាំង',
    salaryLocalUsd: '$550 – $2,600 / mo',
    salaryRemoteUsd: '$4,000 – $12,000+ / mo',
    courseIds: ['arch', 'os', 'net', 'dsa', 'math'],
    courseRelevanceEn: [
      'Computer Architecture teaches registers, binary/hex masks, endianness, and memory maps.',
      'OS covers interrupts, threads, deadlocks, scheduling, and real-time guarantees.',
      'Networking powers MQTT, BLE, UART, SPI, I2C, and constrained edge links.',
    ],
    courseRelevanceKm: [
      'ស្ថាបត្យកម្មកុំព្យូទ័រ បង្រៀនពី Registers, Binary/Hex, Endianness និង Memory Map។',
      'OS គ្របដណ្តប់ Interrupts, Threads, Deadlocks និង Real-Time Scheduling។',
      'បណ្តាញ គាំទ្រ MQTT, BLE, UART, SPI, I2C សម្រាប់ឧបករណ៍ IoT។',
    ],
    responsibilitiesEn: [
      'Write deterministic C, C++, or Rust firmware with strict memory safety.',
      'Interface sensors, motors, displays, and radios via I2C/SPI/UART/GPIO.',
      'Debug timing issues with oscilloscopes, logic analyzers, and serial logs.',
      'Implement signed OTA firmware updates and encrypted MQTT telemetry.',
      'Optimize power draw for multi-month battery-powered field devices.',
    ],
    responsibilitiesKm: [
      'សរសេរកូដ Firmware ដោយ C, C++ ឬ Rust ដែលសុវត្ថិភាពអង្គចងចាំខ្ពស់។',
      'តភ្ជាប់ Sensor, ម៉ូទ័រ និងអេក្រង់តាមរយៈ I2C, SPI, UART, GPIO។',
      'វិភាគកំហុសតាម Serial Monitor និង Logic Analyzer។',
      'រៀបចំ Update Firmware ពីចម្ងាយ (Signed OTA) និងទិន្នន័យ MQTT អ៊ិនគ្រីប។',
      'បន្ថយការប្រើប្រាស់ថាមពលថ្មសម្រាប់ឧបករណ៍ដំឡើងខាងក្រៅ។',
    ],
    languages: ['C', 'C++', 'Rust', 'Assembly', 'Python'],
    frameworksAndTools: ['ESP32 / STM32', 'FreeRTOS', 'Embedded Linux', 'MQTT', 'CMake', 'GDB', 'Wireshark'],
    interviewTopicsEn: ['Pointers, stack vs heap & memory leaks', 'Bitwise manipulation & two’s complement', 'Interrupts, volatile keyword & mutexes', 'I2C vs SPI vs UART protocols', 'IEEE-754 float precision pitfalls'],
    interviewTopicsKm: ['Pointers, Stack vs Heap & Memory Leak', 'Bitwise Manipulation & 2s Complement', 'Interrupts, volatile & Mutex', 'ប្រៀបធៀប I2C, SPI, UART', 'ភាពលម្អៀងរបស់លេខ IEEE-754 Float'],
    portfolioProjectsEn: [
      'ESP32 smart weather/soil node sending signed MQTT JSON telemetry to a dashboard.',
      'Custom C/Rust binary packet parser with CRC/SHA integrity verification.',
      'RTOS multi-task scheduler handling sensor polling, watchdog, and sleep modes.',
    ],
    portfolioProjectsKm: [
      'ប្រព័ន្ធវាស់សំណើមដី និងអាកាសធាតុ ESP32 ផ្ញើទិន្នន័យតាម MQTT ទៅ Dashboard។',
      'កម្មវិធីបំបែកទិន្នន័យ Binary Packet ដោយ C/Rust មានផ្ទៀងផ្ទាត់ CRC/SHA។',
      'ប្រព័ន្ធកំណត់កិច្ចការ RTOS សន្សំសំចៃថ្ម និង Watchdog Timer។',
    ],
    growthPathEn: ['Firmware Intern / Junior Eng', 'Embedded Systems Engineer', 'Senior Systems / Kernel Eng', 'Principal Hardware-Software Architect'],
    growthPathKm: ['Firmware Intern / Junior Eng', 'Embedded Systems Engineer', 'Senior Systems / Kernel Eng', 'Principal Hardware-Software Architect'],
    skills: [
      { id: 'sys-bits', labelEn: 'Binary, Hex, bitwise masks & IEEE-754 floats', labelKm: 'Binary, Hex, Bitwise & IEEE-754' },
      { id: 'sys-mem', labelEn: 'Pointers, stack/heap & deterministic memory', labelKm: 'Pointers, Stack/Heap & ការគ្រប់គ្រង RAM' },
      { id: 'sys-rtos', labelEn: 'Interrupts, mutexes & watchdog recovery', labelKm: 'Interrupts, Mutex & Watchdog' },
      { id: 'sys-bus', labelEn: 'UART/I2C/SPI & MQTT telemetry protocols', labelKm: 'UART/I2C/SPI & MQTT Telemetry' },
      { id: 'sys-sec', labelEn: 'Signed firmware updates & hash verification', labelKm: 'Signed OTA & ផ្ទៀងផ្ទាត់ Hash' },
    ],
    linkedCsTools: ['base', 'chmod-subnet', 'cron-hash', 'bigo'],
    linkedCyberVerseSections: ['endpoint', 'itspro'],
  },
  {
    id: 'networking',
    order: '09',
    titleEn: 'Network & Infrastructure Engineer',
    titleKm: 'វិស្វករបណ្តាញ & ហេដ្ឋារចនាសម្ព័ន្ធ',
    taglineEn: 'Architect routing, switching, Wi-Fi, fiber, VPNs, and enterprise firewalls.',
    taglineKm: 'រចនាប្រព័ន្ធ Router, Switch, Wi-Fi, Fiber, VPN និង Firewall សម្រាប់ក្រុមហ៊ុន/ធនាគារ។',
    summaryEn:
      'Designs and keeps physical & logical networks running reliably across offices, data centers, ISPs, and campus Wi-Fi with zero loops, clean VLAN segmentation, and high availability.',
    summaryKm:
      'រចនា និងថែរក្សាប្រព័ន្ធបណ្តាញក្នុងការិយាល័យ មជ្ឈមណ្ឌលទិន្នន័យ ISP និងសាកលវិទ្យាល័យ ដោយបែងចែក VLAN ច្បាស់លាស់ មាន VPN សុវត្ថិភាព និងមិនរអាក់រអួល។',
    demandLevel: 'High',
    demandLevelKm: 'តម្រូវការខ្ពស់',
    salaryLocalUsd: '$450 – $2,400 / mo',
    salaryRemoteUsd: '$3,200 – $9,500+ / mo',
    courseIds: ['net', 'sec', 'os', 'arch'],
    courseRelevanceEn: [
      'Computer Networks teaches the OSI model, IPv4/IPv6 CIDR, TCP/UDP, BGP, and OSPF.',
      'Security informs VLAN segmentation, ACL firewalls, WireGuard/IPsec VPNs, and WPA3.',
      'OS & Architecture help tune NIC queues, packet buffers, and Linux routers.',
    ],
    courseRelevanceKm: [
      'បណ្តាញកុំព្យូទ័រ បង្រៀនពី OSI Model, IPv4/IPv6 CIDR, TCP/UDP, BGP និង OSPF។',
      'សន្តិសុខ ជួយរៀបចំ VLAN Segmentation, Firewall ACL, VPN និង WPA3។',
      'OS និងស្ថាបត្យកម្ម ជួយកែលម្អល្បឿន Packet និង Linux Router។',
    ],
    responsibilitiesEn: [
      'Plan IPv4/IPv6 addressing, VLSM subnetting, VLANs, and trunking.',
      'Configure routers, managed switches, firewalls, and site-to-site VPNs.',
      'Diagnose latency, packet loss, DNS failures, and Wi-Fi interference.',
      'Monitor link bandwidth, SNMP traps, failover paths, and backup configs.',
      'Document topologies, rack cabling diagrams, and IPAM spreadsheets.',
    ],
    responsibilitiesKm: [
      'រៀបចំផែនការ IP, Subnetting (VLSM/CIDR), VLAN និង Trunking។',
      'កំណត់រចនាសម្ព័ន្ធ Router, Switch, Firewall និង VPN តភ្ជាប់សាខា។',
      'ដោះស្រាយបញ្ហាយឺត (Latency), Packet Loss, DNS និងការរំខាន Wi-Fi។',
      'តាមដាន Bandwidth, SNMP, ខ្សែបម្រុង (Failover) និងរក្សាទុក Config។',
      'គូរផែនទីបណ្តាញ (Topology) និងកត់ត្រាការតភ្ជាប់ខ្សែក្នុង Rack។',
    ],
    languages: ['Python (Netmiko/Ansible)', 'Bash', 'RouterOS / IOS CLI'],
    frameworksAndTools: ['Cisco / MikroTik / UniFi', 'Wireshark', 'IPv4/IPv6 CIDR', 'WireGuard VPN', 'CyberVerse Network & Speedtest'],
    interviewTopicsEn: ['OSI 7 layers troubleshooting order', 'Subnetting calculations in your head', 'TCP 3-way handshake vs UDP', 'DHCP, DNS, ARP & NAT flow', 'VLANs, STP loops & OSPF routing'],
    interviewTopicsKm: ['ដោះស្រាយបញ្ហាតាម OSI 7 Layers', 'ការគណនា Subnetting / CIDR', 'TCP 3-Way Handshake vs UDP', 'ដំណើរការ DHCP, DNS, ARP & NAT', 'VLAN, STP & OSPF Routing'],
    portfolioProjectsEn: [
      'Multi-VLAN campus topology in Packet Tracer / GNS3 with guest Wi-Fi isolation.',
      'Automated config backup script for routers using Python + SHA-256 diffing.',
      'Office CCTV + PoE + Subnet capacity engineering blueprint.',
    ],
    portfolioProjectsKm: [
      'គម្រោងបណ្តាញ Multi-VLAN ក្នុង Packet Tracer/GNS3 បែងចែក Guest Wi-Fi។',
      'Script Python រក្សាទុក Config របស់ Router ដោយស្វ័យប្រវត្តិ។',
      'ប្លង់គណនាប្រព័ន្ធ CCTV + PoE + IP Subnet សម្រាប់ការិយាល័យ។',
    ],
    growthPathEn: ['IT Support / Network Tech', 'Network Administrator', 'Senior Network Engineer (CCNP)', 'Network & Cloud Architect'],
    growthPathKm: ['IT Support / Network Tech', 'Network Administrator', 'Senior Network Engineer (CCNP)', 'Network & Cloud Architect'],
    skills: [
      { id: 'net-cidr', labelEn: 'Fast IPv4 CIDR & VLSM subnet planning', labelKm: 'គណនា IPv4 CIDR & VLSM Subnet' },
      { id: 'net-osi', labelEn: 'Systematic OSI troubleshooting & DNS/NAT', labelKm: 'វិភាគបញ្ហាតាម OSI, DNS & NAT' },
      { id: 'net-vlan', labelEn: 'VLAN isolation, ACLs & firewall rules', labelKm: 'បែងចែក VLAN, ACL & Firewall' },
      { id: 'net-pcap', labelEn: 'Reading Wireshark captures & throughput tests', labelKm: 'វិភាគ Wireshark & តេស្តល្បឿន' },
      { id: 'net-doc', labelEn: 'Topology mapping & config backups', labelKm: 'គូរប្លង់ Topology & Backup Config' },
    ],
    linkedCsTools: ['chmod-subnet', 'base', 'cron-hash'],
    linkedCyberVerseSections: ['network', 'itspro', 'toolkit', 'tls'],
  },
  {
    id: 'qa-testing',
    order: '10',
    titleEn: 'QA Automation & SDET Engineer',
    titleKm: 'វិស្វករ QA Automation & តេស្តកម្មវិធី',
    taglineEn: 'Catch bugs early with automated browser, API, load, and security tests.',
    taglineKm: 'ស្វែងរកកំហុសកម្មវិធីមុនដាក់ប្រើ ដោយបង្កើតតេស្តស្វ័យប្រវត្តិ Web, API និង Load Test។',
    summaryEn:
      'Protects software quality and release velocity by writing automated E2E, API contract, regression, accessibility, and performance tests directly inside CI/CD pipelines.',
    summaryKm:
      'ការពារគុណភាពកម្មវិធី និងល្បឿនបញ្ចេញកំណែថ្មី ដោយសរសេរកូដតេស្តស្វ័យប្រវត្តិ (E2E, API, Performance, Accessibility) ភ្ជាប់ផ្ទាល់ក្នុង CI/CD។',
    demandLevel: 'High',
    demandLevelKm: 'តម្រូវការខ្ពស់',
    salaryLocalUsd: '$400 – $2,200 / mo',
    salaryRemoteUsd: '$3,000 – $9,500+ / mo',
    courseIds: ['se', 'web', 'dsa', 'db'],
    courseRelevanceEn: [
      'Software Engineering teaches test pyramids, boundary values, and defect lifecycles.',
      'Web & Databases let SDETs assert API payloads, SQL state, and auth edge cases.',
      'Scripting & DSA help build flaky-free, fast parallel test suites.',
    ],
    courseRelevanceKm: [
      'Software Engineering បង្រៀនពី Test Pyramid, Boundary Values និង Bug Lifecycle។',
      'Web & Databases ជួយផ្ទៀងផ្ទាត់ទិន្នន័យ API, SQL និងករណី Login។',
      'DSA ជួយសរសេរតេស្តរត់លឿន និងមិនសូវកំហុស។',
    ],
    responsibilitiesEn: [
      'Design test plans covering happy paths, edge cases, and negative inputs.',
      'Automate cross-browser E2E journeys using Playwright or Cypress.',
      'Validate JSON API schemas, HTTP status codes, and JWT auth guards.',
      'Run load/stress tests (k6/JMeter) and verify accessibility/mobile layouts.',
      'Write reproducible bug reports with logs, traces, and expected outcomes.',
    ],
    responsibilitiesKm: [
      'រៀបចំផែនការតេស្តគ្របដណ្តប់ករណីធម្មតា ករណីគែម (Edge Case) និងទិន្នន័យខុស។',
      'បង្កើតតេស្តស្វ័យប្រវត្តិលើ Browser ដោយ Playwright ឬ Cypress។',
      'ផ្ទៀងផ្ទាត់ទម្រង់ JSON API, Status Code និងសិទ្ធិ JWT។',
      'ធ្វើតេស្តបន្ទុកអ្នកប្រើប្រាស់ (Load Test k6/JMeter) និង Responsive។',
      'សរសេររបាយការណ៍ Bug ច្បាស់លាស់ ភ្ជាប់ជំហានបង្កើតឡើងវិញ និង Log។',
    ],
    languages: ['TypeScript', 'JavaScript', 'Python', 'SQL'],
    frameworksAndTools: ['Playwright', 'Cypress', 'Postman', 'k6', 'Jest / node:test', 'GitHub Actions'],
    interviewTopicsEn: ['Testing pyramid (unit vs integration vs E2E)', 'Boundary value & equivalence partitioning', 'Handling flaky async UI tests', 'API contract & negative security checks', 'Writing actionable bug reports'],
    interviewTopicsKm: ['Testing Pyramid (Unit, Integration, E2E)', 'Boundary Value & Equivalence Testing', 'វិធីកាត់បន្ថយ Flaky Tests', 'តេស្ត API Contract & Security', 'ការសរសេរ Bug Report មានប្រសិទ្ធភាព'],
    portfolioProjectsEn: [
      'Playwright E2E test suite with GitHub Actions HTML report & screenshots.',
      'Automated REST API validator checking JSON schemas, JWT expiry & rate limits.',
      'k6 load-testing benchmark comparing before/after database index tuning.',
    ],
    portfolioProjectsKm: [
      'កញ្ចប់តេស្ត Playwright E2E រត់ស្វ័យប្រវត្តិលើ GitHub Actions។',
      'កម្មវិធីតេស្ត REST API ផ្ទៀងផ្ទាត់ JSON Schema និង JWT Expiry។',
      'របាយការណ៍ Load Test ដោយ k6 ប្រៀបធៀបល្បឿនមុន និងក្រោយបន្ថែម SQL Index។',
    ],
    growthPathEn: ['Manual QA Analyst', 'QA Automation Engineer', 'Senior SDET', 'Quality Engineering Lead'],
    growthPathKm: ['Manual QA Analyst', 'QA Automation Engineer', 'Senior SDET', 'Quality Engineering Lead'],
    skills: [
      { id: 'qa-plan', labelEn: 'Risk-based test plans & edge-case design', labelKm: 'រៀបចំ Test Plan & ករណី Edge Case' },
      { id: 'qa-e2e', labelEn: 'Playwright/Cypress locators & assertions', labelKm: 'តេស្ត E2E ដោយ Playwright/Cypress' },
      { id: 'qa-api', labelEn: 'JSON schema validation & regex assertions', labelKm: 'ផ្ទៀងផ្ទាត់ JSON Schema & Regex' },
      { id: 'qa-sql', labelEn: 'Verifying database state with SQL queries', labelKm: 'ផ្ទៀងផ្ទាត់ទិន្នន័យ Database ដោយ SQL' },
      { id: 'qa-ci', labelEn: 'Running automated gates inside CI/CD', labelKm: 'ភ្ជាប់តេស្តស្វ័យប្រវត្តិក្នុង CI/CD' },
    ],
    linkedCsTools: ['json', 'regex', 'jwt', 'sql'],
    linkedCyberVerseSections: ['vulnerabilities', 'sqli'],
  },
  {
    id: 'graphics-game',
    order: '11',
    titleEn: 'Game Developer & 3D Graphics Engineer',
    titleKm: 'អ្នកអភិវឌ្ឍហ្គេម & ក្រាហ្វិក 3D',
    taglineEn: 'Build real-time 2D/3D engines, shaders, physics, and interactive worlds.',
    taglineKm: 'បង្កើតហ្គេម 2D/3D, ប្រព័ន្ធរូបវិទ្យា, Shaders និងទិដ្ឋភាពអន្តរកម្ម WebGL/Unity/Unreal។',
    summaryEn:
      'Applies heavy linear algebra, algorithms, and frame-budget optimization to create smooth 60fps interactive experiences, games, simulations, and 3D web visualization (like CyberVerse’s 3D Earth!).',
    summaryKm:
      'ប្រើប្រាស់ពិជគណិតលីនេអ៊ែរ ក្បួនដោះស្រាយ និងការបង្កើនល្បឿន Frame Rate ដើម្បីបង្កើតហ្គេម ក្លែងធ្វើវិទ្យាសាស្ត្រ និងក្រាហ្វិក 3D (ដូចជាផែនដី 3D ក្នុង CyberVerse)។',
    demandLevel: 'Growing',
    demandLevelKm: 'កំពុងរីកចម្រើន',
    salaryLocalUsd: '$450 – $2,500 / mo',
    salaryRemoteUsd: '$3,500 – $11,500+ / mo',
    courseIds: ['gfx', 'math', 'dsa', 'arch', 'oop'],
    courseRelevanceEn: [
      'Linear Algebra powers vectors, matrices, quaternions, lighting, and camera transforms.',
      'DSA drives spatial partitioning (BVH/quadtrees), pathfinding (A*), and collision.',
      'Architecture helps hit 16.6ms (60fps) frame budgets with cache-friendly memory.',
    ],
    courseRelevanceKm: [
      'ពិជគណិតលីនេអ៊ែរ ប្រើសម្រាប់ Vectors, Matrices, Lighting និង Camera 3D។',
      'DSA ជួយគណនា Pathfinding (A*), Collision និងបែងចែកទីតាំង Quadtree/BVH។',
      'ស្ថាបត្យកម្មកុំព្យូទ័រ ជួយរក្សាល្បឿន 60fps (16.6ms ក្នុងមួយ Frame)។',
    ],
    responsibilitiesEn: [
      'Implement gameplay loops, physics, AI pathfinding, and input systems.',
      'Write GPU shaders (GLSL/HLSL) for lighting, particles, and post-processing.',
      'Optimize draw calls, textures, memory allocation, and frame pacing.',
      'Build editor tools, level exporters, and multiplayer state synchronization.',
      'Collaborate closely with 3D artists, sound designers, and QA.',
    ],
    responsibilitiesKm: [
      'សរសេរ Gameplay Loop, រូបវិទ្យា, ក្បួន AI Pathfinding និងការបញ្ជា។',
      'សរសេរកូដ GPU Shaders (GLSL/HLSL) សម្រាប់ពន្លឺ ស្រមោល និងបែបផែន។',
      'កែលម្អល្បឿន Draw Calls ទំហំ Texture និងអង្គចងចាំ។',
      'បង្កើតឧបករណ៍កែ Level និងភ្ជាប់ប្រព័ន្ធ Multiplayer។',
      'សហការជាមួយវិចិត្រករ 3D អ្នកធ្វើសំឡេង និងក្រុម QA។',
    ],
    languages: ['C++', 'C#', 'GLSL / HLSL', 'TypeScript (WebGL)'],
    frameworksAndTools: ['Unreal Engine', 'Unity', 'Godot', 'Three.js / WebGL', 'Blender', 'RenderDoc'],
    interviewTopicsEn: ['Dot/cross products & rotation matrices', 'Fixed timestep vs variable deltaTime', 'Collision detection (AABB, sphere, raycast)', 'Big-O spatial indexing & object pooling', 'GPU pipeline & shader optimization'],
    interviewTopicsKm: ['Dot/Cross Product & Rotation Matrices', 'Fixed Timestep vs Delta Time', 'ការរកការប៉ះទង្គិច (AABB, Raycast)', 'Spatial Indexing & Object Pooling', 'GPU Rendering Pipeline & Shaders'],
    portfolioProjectsEn: [
      'Interactive Three.js 3D globe/visualization with custom shaders and smooth orbit.',
      '2D/3D playable game featuring A* pathfinding, physics, and clean HUD.',
      'Small C++ raytracer or particle engine demonstrating SIMD/pooling.',
    ],
    portfolioProjectsKm: [
      'ទិដ្ឋភាព 3D Three.js អន្តរកម្មជាមួយ Custom Shaders និងការបង្វិលរលូន។',
      'ហ្គេម 2D/3D ដែលអាចលេងបានពិត មាន A* Pathfinding និង HUD ស្អាត។',
      'កម្មវិធី Raytracer ឬ Particle Engine តូចមួយដោយ C++។',
    ],
    growthPathEn: ['Junior Gameplay Dev', 'Game / Graphics Programmer', 'Senior Rendering Engineer', 'Technical Director'],
    growthPathKm: ['Junior Gameplay Dev', 'Game / Graphics Programmer', 'Senior Rendering Engineer', 'Technical Director'],
    skills: [
      { id: 'gx-math', labelEn: 'Vectors, dot/cross product & transform matrices', labelKm: 'Vectors, Dot/Cross & Matrices' },
      { id: 'gx-loop', labelEn: 'Delta-time loop, input & state machines', labelKm: 'Game Loop, Input & State Machine' },
      { id: 'gx-dsa', labelEn: 'A* pathfinding, spatial grids & pooling', labelKm: 'A* Pathfinding, Grid & Pooling' },
      { id: 'gx-sh', labelEn: 'Basic vertex/fragment shaders & lighting', labelKm: 'Shaders (GLSL/HLSL) & Lighting' },
      { id: 'gx-perf', labelEn: 'Profiling draw calls & memory at 60fps', labelKm: 'វិភាគ Draw Calls & 60fps Budget' },
    ],
    linkedCsTools: ['bigo', 'algo', 'base'],
    linkedCyberVerseSections: ['network'],
  },
  {
    id: 'product-ux',
    order: '12',
    titleEn: 'Technical Product Manager & UI/UX Engineer',
    titleKm: 'អ្នកគ្រប់គ្រងផលិតផលបច្ចេកវិទ្យា & UI/UX Engineer',
    taglineEn: 'Bridge user needs, accessible design systems, metrics, and engineering.',
    taglineKm: 'ភ្ជាប់តម្រូវការអ្នកប្រើប្រាស់ ការរចនា UI/UX ទិន្នន័យ និងក្រុមវិស្វករ។',
    summaryEn:
      'Ideal for CS students who love understanding both people and technology—turning research into clear specs, prototypes, accessible design systems, and measurable product outcomes.',
    summaryKm:
      'ស័ក្តិសមបំផុតសម្រាប់និស្សិត CS ដែលចូលចិត្តទាំងបច្ចេកវិទ្យា និងការយល់ចិត្តអ្នកប្រើប្រាស់ ដោយបំប្លែងការស្រាវជ្រាវទៅជា Prototype, Design System និងផលិតផលមានគុណភាព។',
    demandLevel: 'High',
    demandLevelKm: 'តម្រូវការខ្ពស់',
    salaryLocalUsd: '$550 – $3,000 / mo',
    salaryRemoteUsd: '$3,800 – $12,000+ / mo',
    courseIds: ['hci', 'se', 'web', 'stats', 'db'],
    courseRelevanceEn: [
      'HCI teaches usability testing, cognitive load, contrast, and responsive hierarchy.',
      'Software Eng & Web help you scope feasible MVPs and build interactive prototypes.',
      'Stats & SQL measure activation, retention funnels, and experiment impact.',
    ],
    courseRelevanceKm: [
      'HCI បង្រៀនពី Usability Testing, ភាពងាយស្រួលប្រើ និង Accessibility។',
      'Software Eng & Web ជួយកំណត់វិសាលភាព MVP និងបង្កើត Prototype ពិត។',
      'ស្ថិតិ និង SQL ជួយវាស់អត្រាអ្នកប្រើប្រាស់ និងលទ្ធផលពិសោធន៍។',
    ],
    responsibilitiesEn: [
      'Interview users, map friction points, and prioritize high-impact roadmaps.',
      'Design wireframes, Figma tokens, and accessible React/Tailwind components.',
      'Write crisp engineering PRDs with acceptance criteria and edge cases.',
      'Analyze product funnels with SQL and run A/B experiments responsibly.',
      'Maintain consistency across desktop, mobile, dark mode, and localized languages.',
    ],
    responsibilitiesKm: [
      'សម្ភាសន៍អ្នកប្រើប្រាស់ រកចំណុចពិបាក និងកំណត់អាទិភាពផែនការផលិតផល។',
      'រចនា Wireframe, Design Tokens និងសមាសធាតុ UI ងាយស្រួលប្រើ។',
      'សរសេរតម្រូវការបច្ចេកទេស (PRD) មានលក្ខខណ្ឌទទួលយកច្បាស់លាស់។',
      'វិភាគទិន្នន័យអ្នកប្រើប្រាស់ដោយ SQL និងវាស់លទ្ធផលកែលម្អ។',
      'រក្សាភាពស៊ីសង្វាក់គ្នាលើកុំព្យូទ័រ ទូរស័ព្ទ Dark Mode និងភាសាខ្មែរ/អង់គ្លេស។',
    ],
    languages: ['HTML / CSS', 'TypeScript', 'SQL'],
    frameworksAndTools: ['Figma', 'Tailwind CSS', 'React', 'WCAG AA', 'Linear / Jira', 'PostHog / GA4'],
    interviewTopicsEn: ['Scoping an MVP under time constraints', 'WCAG contrast, focus & keyboard navigation', 'Measuring retention & funnel drop-off', 'Explaining trade-offs between tech debt & speed', 'Usability testing & bilingual localization'],
    interviewTopicsKm: ['ការកំណត់វិសាលភាព MVP តាមពេលវេលា', 'WCAG Contrast & Keyboard Accessibility', 'ការវាស់អត្រា Retention & Funnel', 'ការថ្លឹងថ្លែងរវាងល្បឿន និងគុណភាពកូដ', 'Usability Testing & ការគាំទ្រភាសាខ្មែរ'],
    portfolioProjectsEn: [
      'Case study redesigning a complex university portal with before/after usability metrics.',
      'Accessible React + Tailwind component library with light/dark & Khmer typography.',
      'Product PRD + SQL funnel notebook analyzing real user onboarding.',
    ],
    portfolioProjectsKm: [
      'ករណីសិក្សាកែលម្អ Portal សាកលវិទ្យាល័យ មានទិន្នន័យប្រៀបធៀបមុន និងក្រោយ។',
      'បណ្ណាល័យ UI Component (Light/Dark + ពុម្ពអក្សរខ្មែរ) មាន Accessibility។',
      'ឯកសារ PRD រួមជាមួយ SQL វិភាគដំណើរការចុះឈ្មោះអ្នកប្រើប្រាស់។',
    ],
    growthPathEn: ['Associate PM / UI Engineer', 'Product Manager / Design Eng', 'Senior PM / Staff Design Eng', 'VP of Product / Design Lead'],
    growthPathKm: ['Associate PM / UI Engineer', 'Product Manager / Design Eng', 'Senior PM / Staff Design Eng', 'VP of Product / Design Lead'],
    skills: [
      { id: 'ux-a11y', labelEn: 'WCAG AA contrast, keyboard & mobile ergonomics', labelKm: 'WCAG Contrast, Keyboard & ទូរស័ព្ទ' },
      { id: 'ux-sys', labelEn: 'Reusable design tokens & component states', labelKm: 'Design Tokens & Component States' },
      { id: 'ux-prd', labelEn: 'Writing clear specs & acceptance criteria', labelKm: 'សរសេរ PRD & Acceptance Criteria' },
      { id: 'ux-sql', labelEn: 'Measuring funnels with SQL & metrics', labelKm: 'វិភាគ Funnel អ្នកប្រើដោយ SQL' },
      { id: 'ux-proto', labelEn: 'Building interactive web prototypes', labelKm: 'បង្កើត Interactive Prototype' },
    ],
    linkedCsTools: ['json', 'sql', 'regex'],
    linkedCyberVerseSections: ['settings', 'reports'],
  },
];

export interface CourseMatchResult {
  career: CsCareerPath;
  matchedCount: number;
  totalRequired: number;
  matchPct: number;
  matchedCourseIds: string[];
}

export function matchCareersByCourses(selectedCourseIds: string[]): CourseMatchResult[] {
  const picked = new Set(selectedCourseIds);
  return CS_CAREER_PATHS.map((career) => {
    const matchedCourseIds = career.courseIds.filter((id) => picked.has(id));
    const matchedCount = matchedCourseIds.length;
    const totalRequired = career.courseIds.length;
    const matchPct =
      totalRequired > 0 ? Math.round((matchedCount / totalRequired) * 100) : 0;
    return {
      career,
      matchedCount,
      totalRequired,
      matchPct,
      matchedCourseIds,
    };
  }).sort((a, b) => {
    if (b.matchPct !== a.matchPct) return b.matchPct - a.matchPct;
    return b.matchedCount - a.matchedCount;
  });
}

export function computeChecklistProgress(
  career: CsCareerPath,
  completedSkillIds: string[]
): { done: number; total: number; pct: number } {
  const set = new Set(completedSkillIds);
  const total = career.skills.length;
  const done = career.skills.filter((s) => set.has(s.id)).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, pct };
}
