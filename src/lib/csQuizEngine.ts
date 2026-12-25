import type { CsToolTabId, CsTrackId } from './csCareerData';

export type QuizDifficulty = 'foundations' | 'intermediate' | 'advanced';

export interface CsQuizOption {
  labelEn: string;
  labelKm: string;
}

export interface CsQuizQuestion {
  id: string;
  trackId: CsTrackId;
  difficulty: QuizDifficulty;
  questionEn: string;
  questionKm: string;
  options: [CsQuizOption, CsQuizOption, CsQuizOption, CsQuizOption];
  correctIndex: 0 | 1 | 2 | 3;
  explanationEn: string;
  explanationKm: string;
  linkedTool?: CsToolTabId;
}

export interface QuizSelectionConfig {
  trackId: CsTrackId | 'all';
  difficulty: QuizDifficulty | 'all';
  count: number;
  seed?: number;
}

export interface TrackScoreBreakdown {
  trackId: CsTrackId;
  correct: number;
  total: number;
  pct: number;
}

export type ReadinessTier = 'ready' | 'developing' | 'building';

export interface QuizScoreResult {
  correctCount: number;
  totalCount: number;
  scorePct: number;
  tier: ReadinessTier;
  byTrack: TrackScoreBreakdown[];
  missedTools: CsToolTabId[];
  missedQuestionIds: string[];
}

export interface QuizAttemptRecord {
  id: string;
  completedAt: string;
  trackId: CsTrackId | 'all';
  difficulty: QuizDifficulty | 'all';
  correctCount: number;
  totalCount: number;
  scorePct: number;
  durationSec: number;
}

export const CS_QUIZ_BANK: CsQuizQuestion[] = [
  // 1. Software Engineering (software)
  {
    id: 'sw-1',
    trackId: 'software',
    difficulty: 'foundations',
    questionEn: 'What is the average-case time complexity of searching for a key in a balanced Hash Map?',
    questionKm: 'តើភាពស្មុគស្មាញពេលវេលាជាមធ្យម (Average-Case Time Complexity) នៃការស្វែងរក Key ក្នុង Hash Map គឺជាអ្វី?',
    options: [
      { labelEn: 'O(1)', labelKm: 'O(1) — ថេរ' },
      { labelEn: 'O(log n)', labelKm: 'O(log n) — ឡូការីត' },
      { labelEn: 'O(n)', labelKm: 'O(n) — លីនេអ៊ែរ' },
      { labelEn: 'O(n log n)', labelKm: 'O(n log n)' },
    ],
    correctIndex: 0,
    explanationEn: 'A hash function computes the bucket index directly, giving O(1) average lookup time. Only severe collisions degrade lookup toward O(n).',
    explanationKm: 'Hash Function គណនាទីតាំង Bucket ដោយផ្ទាល់ ដូច្នេះជាមធ្យមវាចំណាយពេល O(1)។ មានតែករណី Hash Collision ច្រើនប៉ុណ្ណោះដែលធ្វើឱ្យយឺតដល់ O(n)។',
    linkedTool: 'bigo',
  },
  {
    id: 'sw-2',
    trackId: 'software',
    difficulty: 'intermediate',
    questionEn: 'Which sorting algorithm guarantees O(n log n) worst-case time complexity AND is stable?',
    questionKm: 'តើក្បួនដោះស្រាយ Sorting មួយណាដែលធានាល្បឿន O(n log n) សូម្បីករណីអាក្រក់បំផុត (Worst Case) និងជា Stable Sort?',
    options: [
      { labelEn: 'Quick Sort (last-element pivot)', labelKm: 'Quick Sort (Pivot ចុងក្រោយ)' },
      { labelEn: 'Merge Sort', labelKm: 'Merge Sort' },
      { labelEn: 'Bubble Sort', labelKm: 'Bubble Sort' },
      { labelEn: 'Selection Sort', labelKm: 'Selection Sort' },
    ],
    correctIndex: 1,
    explanationEn: 'Merge Sort splits recursively in half and merges in linear time, guaranteeing O(n log n) in best, average, and worst cases while preserving equal-key order.',
    explanationKm: 'Merge Sort បំបែកទិន្នន័យជាពាក់កណ្តាល ហើយបញ្ចូលគ្នាវិញក្នុងពេល O(n) ដែលធានា O(n log n) គ្រប់ករណី និងរក្សាលំដាប់ដើមនៃតម្លៃស្មើគ្នា។',
    linkedTool: 'algo',
  },
  {
    id: 'sw-3',
    trackId: 'software',
    difficulty: 'advanced',
    questionEn: 'Why should an HTTP API use an Idempotency-Key header on payment POST requests?',
    questionKm: 'ហេតុអ្វីបានជា HTTP API គួរប្រើ Idempotency-Key Header លើសំណើ POST បង់ប្រាក់?',
    options: [
      { labelEn: 'To encrypt the JSON payload without TLS', labelKm: 'ដើម្បីអ៊ិនគ្រីប JSON ដោយមិនចាំបាច់ប្រើ TLS' },
      { labelEn: 'To prevent duplicate charges when a client retries a timed-out request', labelKm: 'ដើម្បីការពារការកាត់ប្រាក់ស្ទួន ពេលអតិថិជនផ្ញើសំណើឡើងវិញក្រោយដាច់ពេល' },
      { labelEn: 'To bypass CORS preflight checks in browsers', labelKm: 'ដើម្បីរំលងការពិនិត្យ CORS ក្នុង Browser' },
      { labelEn: 'To compress large response bodies faster than gzip', labelKm: 'ដើម្បីបង្រួមទំហំទិន្នន័យឆ្លើយតបឱ្យលឿនជាង gzip' },
    ],
    correctIndex: 1,
    explanationEn: 'Network timeouts happen after the server commits a charge. Storing the Idempotency-Key lets retries return the original result safely instead of charging twice.',
    explanationKm: 'ពេលដាច់បណ្តាញ ម៉ាស៊ីនមេអាចកាត់ប្រាក់រួចហើយ។ Idempotency-Key អនុញ្ញាតឱ្យសំណើសាកល្បងឡើងវិញទទួលលទ្ធផលដើម ដោយមិនកាត់ប្រាក់ពីរដងឡើយ។',
    linkedTool: 'json',
  },

  // 2. Data Science & Machine Learning (data-ai)
  {
    id: 'da-1',
    trackId: 'data-ai',
    difficulty: 'foundations',
    questionEn: 'When a model scores 99% accuracy on training data but 62% on unseen test data, what is occurring?',
    questionKm: 'នៅពេល Model ទទួលបានភាពត្រឹមត្រូវ 99% លើទិន្នន័យហ្វឹកហាត់ ប៉ុន្តែបានត្រឹម 62% លើទិន្នន័យតេស្តថ្មី តើបញ្ហានេះហៅថាអ្វី?',
    options: [
      { labelEn: 'Underfitting', labelKm: 'Underfitting (រៀនមិនទាន់គ្រប់)' },
      { labelEn: 'Overfitting', labelKm: 'Overfitting (ទន្ទេញចាំទិន្នន័យហ្វឹកហាត់)' },
      { labelEn: 'Data Leakage from test labels only', labelKm: 'Data Leakage ពីស្លាកតេស្តតែប៉ុណ្ណោះ' },
      { labelEn: 'Gradient vanishing in inference', labelKm: 'Gradient Vanishing ពេលប្រើប្រាស់' },
    ],
    correctIndex: 1,
    explanationEn: 'Overfitting means the model memorized noise in the training set rather than general patterns. Regularization, more data, or simpler models fix it.',
    explanationKm: 'Overfitting មានន័យថា Model ចងចាំសូម្បីចំណុចរំខានក្នុងទិន្នន័យហ្វឹកហាត់ មិនចេះបកស្រាយទិន្នន័យថ្មី។ ដោះស្រាយដោយ Regularization ឬបន្ថែមទិន្នន័យ។',
  },
  {
    id: 'da-2',
    trackId: 'data-ai',
    difficulty: 'intermediate',
    questionEn: 'In a highly imbalanced fraud dataset (0.5% fraud), which metric is MORE informative than raw accuracy?',
    questionKm: 'ក្នុងទិន្នន័យរកការក្លែងបន្លំដែលមិនមានតុល្យភាព (មានក្លែងបន្លំតែ 0.5%) តើរង្វាស់មួយណាមានប្រយោជន៍ជាង Accuracy ធម្មតា?',
    options: [
      { labelEn: 'Precision, Recall, and F1 / PR-AUC', labelKm: 'Precision, Recall និង F1 / PR-AUC' },
      { labelEn: 'Total row count', labelKm: 'ចំនួនជួរដេកសរុប' },
      { labelEn: 'Training epoch speed', labelKm: 'ល្បឿន Training Epoch' },
      { labelEn: 'R-squared (R2) score', labelKm: 'ពិន្ទុ R-squared (R2)' },
    ],
    correctIndex: 0,
    explanationEn: 'A dumb model predicting "never fraud" gets 99.5% accuracy while catching zero fraud. Precision/Recall and PR-AUC expose true minority-class detection.',
    explanationKm: 'Model ដែលទាយថា «គ្មានការក្លែងបន្លំ» រហូត ក៏បាន Accuracy 99.5% ដែរ ប៉ុន្តែរកមិនឃើញករណីពិត។ ដូច្នេះ Precision/Recall និង PR-AUC ទើបវាស់បានពិតប្រាកដ។',
  },
  {
    id: 'da-3',
    trackId: 'data-ai',
    difficulty: 'advanced',
    questionEn: 'Why must feature scaling (e.g., StandardScaler) be fit ONLY on the training split?',
    questionKm: 'ហេតុអ្វីបានជា Feature Scaling (ដូចជា StandardScaler) ត្រូវគណនា (fit) តែលើទិន្នន័យ Training ប៉ុណ្ណោះ?',
    options: [
      { labelEn: 'Because test sets cannot contain negative values', labelKm: 'ព្រោះទិន្នន័យតេស្តមិនអាចមានតម្លៃអវិជ្ជមាន' },
      { labelEn: 'To prevent data leakage from test-set mean and variance into training', labelKm: 'ដើម្បីការពារ Data Leakage ពីមធ្យមភាគ និងគម្លាតនៃទិន្នន័យតេស្តចូលមក Training' },
      { labelEn: 'To reduce RAM usage during GPU matrix multiplication', labelKm: 'ដើម្បីកាត់បន្ថយ RAM ពេលគណនាលើ GPU' },
      { labelEn: 'Because cross-validation removes the need for scaling', labelKm: 'ព្រោះ Cross-validation ធ្វើឱ្យមិនបាច់ Scale' },
    ],
    correctIndex: 1,
    explanationEn: 'Computing mean/std across the full dataset leaks test distribution statistics into training, causing overly optimistic offline evaluation scores.',
    explanationKm: 'ការគណនាមធ្យមភាគលើទិន្នន័យទាំងអស់ ធ្វើឱ្យព័ត៌មានទិន្នន័យតេស្តលេចធ្លាយចូលក្នុង Model ហើយផ្តល់ពិន្ទុខ្ពស់ក្លែងក្លាយ។',
  },

  // 3. Cybersecurity & SOC (security)
  {
    id: 'sec-1',
    trackId: 'security',
    difficulty: 'foundations',
    questionEn: 'What is the PRIMARY defense against SQL Injection in backend database queries?',
    questionKm: 'តើវិធីការពារសំខាន់បំផុត (Primary Defense) ប្រឆាំងនឹង SQL Injection គឺជាអ្វី?',
    options: [
      { labelEn: 'Hiding database table names with Base64', labelKm: 'លាក់ឈ្មោះ Table ដោយប្រើ Base64' },
      { labelEn: 'Using parameterized queries / prepared statements', labelKm: 'ប្រើ Parameterized Queries / Prepared Statements' },
      { labelEn: 'Checking input only with client-side JavaScript', labelKm: 'ពិនិត្យទិន្នន័យតែនៅខាង Frontend JavaScript' },
      { labelEn: 'Switching from HTTP GET to POST', labelKm: 'ប្តូរពី HTTP GET ទៅជា POST' },
    ],
    correctIndex: 1,
    explanationEn: 'Prepared statements separate SQL structure from user data so injected quotes or keywords are always treated strictly as literal values.',
    explanationKm: 'Prepared Statements បំបែករចនាសម្ព័ន្ធកូដ SQL ចេញពីទិន្នន័យអ្នកប្រើប្រាស់ ដូច្នេះសញ្ញា និងពាក្យបញ្ជាដែលបញ្ចូលមិនអាចដំណើរការជា SQL បានឡើយ។',
    linkedTool: 'sql',
  },
  {
    id: 'sec-2',
    trackId: 'security',
    difficulty: 'intermediate',
    questionEn: 'When inspecting an incoming JWT, which security flaw makes the token immediately unsafe?',
    questionKm: 'នៅពេលពិនិត្យ JWT Token តើចំណុចខ្សោយសន្តិសុខមួយណាដែលធ្វើឱ្យ Token នោះគ្មានសុវត្ថិភាពភ្លាមៗ?',
    options: [
      { labelEn: 'The header sets "alg": "none" (unsigned token)', labelKm: 'Header កំណត់ "alg": "none" (គ្មានហត្ថលេខាការពារ)' },
      { labelEn: 'The payload includes an "exp" expiration claim', labelKm: 'Payload មានកំណត់ពេលផុតកំណត់ "exp"' },
      { labelEn: 'The payload uses Base64URL encoding', labelKm: 'Payload ប្រើការបម្លែង Base64URL' },
      { labelEn: 'The token contains three dot-separated segments', labelKm: 'Token មាន ៣ ផ្នែកបំបែកដោយសញ្ញាចុច' },
    ],
    correctIndex: 0,
    explanationEn: 'If a server accepts "alg": "none", any attacker can forge arbitrary admin claims without knowing any signing key. Always enforce an explicit algorithm allowlist.',
    explanationKm: 'បើម៉ាស៊ីនមេទទួលយក "alg": "none" អ្នកវាយប្រហារអាចក្លែងបន្លំសិទ្ធិ Admin ដោយមិនចាំបាច់មាន Key ឡើយ។',
    linkedTool: 'jwt',
  },
  {
    id: 'sec-3',
    trackId: 'security',
    difficulty: 'advanced',
    questionEn: 'Which regex pattern is MOST vulnerable to Catastrophic Backtracking (ReDoS)?',
    questionKm: 'តើទម្រង់ Regex មួយណាដែលងាយរងគ្រោះបំផុតពី Catastrophic Backtracking (ReDoS)?',
    options: [
      { labelEn: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$', labelKm: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' },
      { labelEn: '^(a+)+$', labelKm: '^(a+)+$ (Nested Quantifiers)' },
      { labelEn: '^https://[a-z0-9.-]+$', labelKm: '^https://[a-z0-9.-]+$' },
      { labelEn: '\\b[A-Fa-f0-9]{32}\\b', labelKm: '\\b[A-Fa-f0-9]{32}\\b' },
    ],
    correctIndex: 1,
    explanationEn: 'Nested quantifiers like (a+)+ force exponential backtracking on non-matching input such as "aaaaaaaaaaaaaaaaX", pinning a CPU core.',
    explanationKm: 'Nested Quantifiers ដូចជា (a+)+ ធ្វើឱ្យ Regex Engine សាកល្បងផ្លូវផ្គូផ្គងកើនឡើងជា Exponential ពេលអត្ថបទមិនត្រូវគ្នា រហូតដល់ CPU គាំង។',
    linkedTool: 'regex',
  },

  // 4. Cloud, DevOps & SRE (cloud-devops)
  {
    id: 'cld-1',
    trackId: 'cloud-devops',
    difficulty: 'foundations',
    questionEn: 'When does the cron expression "0 2 * * 1" execute (in UTC)?',
    questionKm: 'តើ Cron Expression "0 2 * * 1" នឹងដំណើរការនៅពេលណា (តាមម៉ោង UTC)?',
    options: [
      { labelEn: 'Every day at 02:01', labelKm: 'រៀងរាល់ថ្ងៃម៉ោង 02:01' },
      { labelEn: 'Every Monday at 02:00', labelKm: 'រៀងរាល់ថ្ងៃច័ន្ទ ម៉ោង 02:00' },
      { labelEn: 'On the 1st of every month at 02:00', labelKm: 'ថ្ងៃទី ១ រៀងរាល់ខែ ម៉ោង 02:00' },
      { labelEn: 'Every 2 hours on Sunday', labelKm: 'រៀងរាល់ ២ ម៉ោងនៅថ្ងៃអាទិត្យ' },
    ],
    correctIndex: 1,
    explanationEn: 'Cron fields are: minute (0), hour (2), day-of-month (*), month (*), day-of-week (1 = Monday).',
    explanationKm: 'លំដាប់ Cron គឺ៖ នាទី (0), ម៉ោង (2), ថ្ងៃក្នុងខែ (*), ខែ (*), ថ្ងៃក្នុងសប្តាហ៍ (1 = ថ្ងៃច័ន្ទ)។',
    linkedTool: 'cron-hash',
  },
  {
    id: 'cld-2',
    trackId: 'cloud-devops',
    difficulty: 'intermediate',
    questionEn: 'Which Linux permission mode allows the owner to read/write/execute, group to read/execute, and others NO access?',
    questionKm: 'តើសិទ្ធិ Linux (chmod) មួយណាដែលឱ្យ Owner (rwx), Group (r-x) និង Others គ្មានសិទ្ធិ (---)?',
    options: [
      { labelEn: 'chmod 755', labelKm: 'chmod 755' },
      { labelEn: 'chmod 750', labelKm: 'chmod 750' },
      { labelEn: 'chmod 644', labelKm: 'chmod 644' },
      { labelEn: 'chmod 777', labelKm: 'chmod 777' },
    ],
    correctIndex: 1,
    explanationEn: 'r=4, w=2, x=1. Owner: 4+2+1=7, Group: 4+0+1=5, Others: 0+0+0=0 -> 750 (rwxr-x---).',
    explanationKm: 'r=4, w=2, x=1។ Owner: 4+2+1=7, Group: 4+0+1=5, Others: 0 -> 750 (rwxr-x---)។',
    linkedTool: 'chmod-subnet',
  },
  {
    id: 'cld-3',
    trackId: 'cloud-devops',
    difficulty: 'advanced',
    questionEn: 'In Kubernetes, what happens when a container repeatedly fails its Readiness Probe (but passes Liveness Probe)?',
    questionKm: 'ក្នុង Kubernetes តើមានអ្វីកើតឡើងនៅពេល Container ធ្លាក់ Readiness Probe ប៉ុន្តែជាប់ Liveness Probe?',
    options: [
      { labelEn: 'The Pod is deleted immediately from the cluster', labelKm: 'Pod ត្រូវបានលុបចោលពី Cluster ភ្លាមៗ' },
      { labelEn: 'The Pod is removed from Service load-balancing endpoints without restarting', labelKm: 'Pod ត្រូវដកចេញពីការទទួល Traffic ដោយមិន Restart' },
      { labelEn: 'The entire Worker Node is rebooted', labelKm: 'Worker Node ទាំងមូលត្រូវ Restart' },
      { labelEn: 'CPU quota is automatically doubled', labelKm: 'កូតា CPU កើនឡើងទ្វេដងស្វ័យប្រវត្តិ' },
    ],
    correctIndex: 1,
    explanationEn: 'Readiness controls traffic routing; Liveness controls container restarts. Separating them prevents cascading restarts during temporary DB slowdowns.',
    explanationKm: 'Readiness គ្រប់គ្រងការបញ្ជូន Traffic រីឯ Liveness គ្រប់គ្រងការ Restart។ ការដក Traffic ជួយកុំឱ្យ Pod Restart ជាន់គ្នាពេល DB យឺតបណ្តោះអាសន្ន។',
  },

  // 5. Database Administrator & Data Engineering (database)
  {
    id: 'db-1',
    trackId: 'database',
    difficulty: 'foundations',
    questionEn: 'In SQL, which clause filters aggregated groups AFTER GROUP BY is computed?',
    questionKm: 'ក្នុង SQL តើពាក្យបញ្ជា (Clause) មួយណាប្រើសម្រាប់ច្រោះក្រុមទិន្នន័យ បន្ទាប់ពី GROUP BY?',
    options: [
      { labelEn: 'WHERE', labelKm: 'WHERE' },
      { labelEn: 'HAVING', labelKm: 'HAVING' },
      { labelEn: 'ORDER BY', labelKm: 'ORDER BY' },
      { labelEn: 'DISTINCT', labelKm: 'DISTINCT' },
    ],
    correctIndex: 1,
    explanationEn: 'WHERE filters individual rows before grouping; HAVING filters grouped aggregate results like COUNT(*) or AVG(gpa) afterward.',
    explanationKm: 'WHERE ច្រោះជួរដេកមុនពេលដាក់ជាក្រុម ចំណែក HAVING ច្រោះលទ្ធផលក្រោយពេលគណនា Aggregate ដូចជា COUNT(*) ឬ AVG()។',
    linkedTool: 'sql',
  },
  {
    id: 'db-2',
    trackId: 'database',
    difficulty: 'intermediate',
    questionEn: 'Which B-Tree composite index order best supports: WHERE major = ? AND gpa >= ? ORDER BY gpa DESC?',
    questionKm: 'តើលំដាប់ Composite Index មួយណាល្អបំផុតសម្រាប់ WHERE major = ? AND gpa >= ? ORDER BY gpa DESC?',
    options: [
      { labelEn: '(gpa, major)', labelKm: '(gpa, major)' },
      { labelEn: '(major, gpa)', labelKm: '(major, gpa)' },
      { labelEn: '(id, major)', labelKm: '(id, major)' },
      { labelEn: 'No index is helpful for range queries', labelKm: 'មិនចាំបាច់ប្រើ Index សម្រាប់ Range Query' },
    ],
    correctIndex: 1,
    explanationEn: 'Put equality predicates first (major), then range/sort columns (gpa) so the database seeks directly into the sorted major slice.',
    explanationKm: 'ដាក់ Column ប្រៀបធៀបស្មើ (=) នៅមុន (major) រួចដាក់ Column ចន្លោះ/តម្រៀប (gpa) តាមក្រោយ ដើម្បីឱ្យ Database ស្វែងរកបានលឿនបំផុត។',
    linkedTool: 'sql',
  },
  {
    id: 'db-3',
    trackId: 'database',
    difficulty: 'advanced',
    questionEn: 'Which ACID property guarantees that once a database transaction commits, it survives a sudden power loss?',
    questionKm: 'តើលក្ខណៈ ACID មួយណាដែលធានាថា Transaction ដែលបាន Commit រួចនឹងមិនបាត់បង់ ទោះដាច់ភ្លើងភ្លាមៗ?',
    options: [
      { labelEn: 'Atomicity', labelKm: 'Atomicity (ទាំងអស់ ឬគ្មានសោះ)' },
      { labelEn: 'Consistency', labelKm: 'Consistency (ភាពត្រឹមត្រូវតាមច្បាប់)' },
      { labelEn: 'Isolation', labelKm: 'Isolation (ឯករាជ្យពី Transaction ផ្សេង)' },
      { labelEn: 'Durability', labelKm: 'Durability (រក្សាទុកជាប់លាប់)' },
    ],
    correctIndex: 3,
    explanationEn: 'Durability relies on write-ahead logging (WAL) flushed to non-volatile disk before sending commit acknowledgment to the client.',
    explanationKm: 'Durability ប្រើ Write-Ahead Log (WAL) សរសេរចុះ Disk ជាមុនសិន មុននឹងឆ្លើយតបថា Commit ជោគជ័យ។',
  },

  // 6. Mobile Development (mobile)
  {
    id: 'mob-1',
    trackId: 'mobile',
    difficulty: 'foundations',
    questionEn: 'Where should sensitive OAuth refresh tokens be stored on iOS and Android devices?',
    questionKm: 'តើ Refresh Token សម្ងាត់គួររក្សាទុកនៅឯណាលើឧបករណ៍ iOS និង Android?',
    options: [
      { labelEn: 'Plain SharedPreferences / UserDefaults', labelKm: 'SharedPreferences / UserDefaults ធម្មតា' },
      { labelEn: 'iOS Keychain / Android Encrypted Keystore', labelKm: 'iOS Keychain / Android Encrypted Keystore' },
      { labelEn: 'Hardcoded constant in app source code', labelKm: 'សរសេរជាប់ក្នុងកូដកម្មវិធី' },
      { labelEn: 'Public Downloads folder as JSON', labelKm: 'ថត Downloads សាធារណៈជា JSON' },
    ],
    correctIndex: 1,
    explanationEn: 'Keychain and Android Keystore use hardware-backed encryption (Secure Enclave / TEE) isolated from other apps and plain backups.',
    explanationKm: 'Keychain និង Keystore ប្រើការអ៊ិនគ្រីបកម្រិត Hardware ដែលកម្មវិធីដទៃមិនអាចលួចអានបានឡើយ។',
    linkedTool: 'jwt',
  },
  {
    id: 'mob-2',
    trackId: 'mobile',
    difficulty: 'intermediate',
    questionEn: 'Why must a mobile app parse JSON and resize images OFF the main UI thread?',
    questionKm: 'ហេតុអ្វីបានជាកម្មវិធីទូរស័ព្ទត្រូវវិភាគ JSON ធំៗ និងប្តូរទំហំរូបភាពនៅក្រៅ Main UI Thread?',
    options: [
      { labelEn: 'To prevent dropped frames (jank) and ANR/watchdog freezes', labelKm: 'ដើម្បីការពារការទាក់អេក្រង់ (Dropped Frames) និងការគាំង ANR' },
      { labelEn: 'Because mobile CPUs disallow JSON on thread 0', labelKm: 'ព្រោះ CPU ទូរស័ព្ទហាមអាន JSON លើ Thread 0' },
      { labelEn: 'To bypass App Store review rules', labelKm: 'ដើម្បីរំលងការត្រួតពិនិត្យ App Store' },
      { labelEn: 'To lower cellular bandwidth usage', labelKm: 'ដើម្បីសន្សំទិន្នន័យអ៊ីនធឺណិត' },
    ],
    correctIndex: 0,
    explanationEn: 'At 60–120 Hz, each UI frame has only 8–16 ms. Blocking the main thread drops frames and triggers OS "App Not Responding" termination.',
    explanationKm: 'នៅលើអេក្រង់ 60–120Hz មួយ Frame មានពេលតែ 8–16ms ប៉ុណ្ណោះ។ បើ Main Thread ជាប់រវល់ កម្មវិធីនឹងទាក់ ឬគាំង ANR។',
    linkedTool: 'json',
  },
  {
    id: 'mob-3',
    trackId: 'mobile',
    difficulty: 'advanced',
    questionEn: 'In an offline-first mobile app, what pattern ensures user edits survive flaky networks?',
    questionKm: 'ក្នុងកម្មវិធីទូរស័ព្ទ Offline-First តើវិធីសាស្ត្រមួយណាធានាថាការកែប្រែរបស់អ្នកប្រើមិនបាត់ពេលអ៊ីនធឺណិតរអាក់រអួល?',
    options: [
      { labelEn: 'Disabling all buttons whenever Wi-Fi drops', labelKm: 'បិទប៊ូតុងទាំងអស់រាល់ពេលដាច់ Wi-Fi' },
      { labelEn: 'Local DB write + persistent sync queue with conflict resolution', labelKm: 'សរសេរចូល Local DB + ជួរ Sync និងវិធីដោះស្រាយទិន្នន័យជាន់គ្នា' },
      { labelEn: 'Keeping edits only inside React component useState', labelKm: 'រក្សាទុកតែក្នុង Memory useState' },
      { labelEn: 'Polling the server every 100ms continuously', labelKm: 'ហៅ Server រៀងរាល់ 100ms ជាប់ជានិច្ច' },
    ],
    correctIndex: 1,
    explanationEn: 'Writing to SQLite/Room/CoreData first gives instant UX, and a retryable outbox queue reconciles conflicts once connectivity returns.',
    explanationKm: 'ការសរសេរចូល SQLite ក្នុងម៉ាស៊ីនជាមុនធ្វើឱ្យកម្មវិធីដើរលឿន ហើយ Sync Queue នឹងបញ្ជូនឡើង Server ពេលមានអ៊ីនធឺណិតវិញ។',
  },

  // 7. Systems, Embedded & IoT (systems-iot)
  {
    id: 'sys-1',
    trackId: 'systems-iot',
    difficulty: 'foundations',
    questionEn: 'What is the hexadecimal representation of the decimal integer 255?',
    questionKm: 'តើតម្លៃលេខគោលដប់ 255 ស្មើនឹងប៉ុន្មានក្នុងប្រព័ន្ធគោលដប់ប្រាំមួយ (Hexadecimal)?',
    options: [
      { labelEn: '0xFE', labelKm: '0xFE' },
      { labelEn: '0xFF', labelKm: '0xFF' },
      { labelEn: '0x100', labelKm: '0x100' },
      { labelEn: '0x7F', labelKm: '0x7F' },
    ],
    correctIndex: 1,
    explanationEn: '255 = (15 × 16) + 15 = 0xFF, which is also 11111111 in binary (the maximum unsigned 8-bit byte).',
    explanationKm: '255 = (15 × 16) + 15 = 0xFF ឬ 11111111 ក្នុងប្រព័ន្ធ Binary (តម្លៃអតិបរមានៃ 8-bit Byte)។',
    linkedTool: 'base',
  },
  {
    id: 'sys-2',
    trackId: 'systems-iot',
    difficulty: 'intermediate',
    questionEn: 'Why does 0.1 + 0.2 not equal exactly 0.3 in IEEE-754 floating-point arithmetic?',
    questionKm: 'ហេតុអ្វីបានជា 0.1 + 0.2 មិនស្មើនឹង 0.3 ពិតប្រាកដក្នុងប្រព័ន្ធទសភាគ IEEE-754?',
    options: [
      { labelEn: 'CPUs round all numbers to integers internally', labelKm: 'CPU បង្គត់គ្រប់លេខទៅជាចំនួនគត់' },
      { labelEn: '0.1 and 0.2 are repeating fractions in base-2 binary and get truncated to finite mantissa bits', labelKm: '0.1 និង 0.2 ជាប្រភាគវិលជុំក្នុងប្រព័ន្ធគោលពីរ ហើយត្រូវកាត់តាមចំនួន Mantissa Bits' },
      { labelEn: 'JavaScript uses base-8 octal for decimals', labelKm: 'JavaScript ប្រើគោលប្រាំបីសម្រាប់ទសភាគ' },
      { labelEn: 'It is a hardware defect only found on ARM chips', labelKm: 'វាជាកំហុស Hardware លើបន្ទះឈីប ARM' },
    ],
    correctIndex: 1,
    explanationEn: 'Just as 1/3 repeats forever in base-10, 1/10 repeats forever in binary. For money calculations, always use integer cents or Decimal types.',
    explanationKm: 'ដូច 1/3 វិលជុំក្នុងគោលដប់ 1/10 ក៏វិលជុំក្នុងគោលពីរដែរ។ សម្រាប់ប្រាក់កាស គួរប្រើចំនួនគត់ (សេន) ឬ Decimal Type។',
    linkedTool: 'base',
  },
  {
    id: 'sys-3',
    trackId: 'systems-iot',
    difficulty: 'advanced',
    questionEn: 'What does bitwise operation (flags & 0x04) !== 0 test on a hardware register?',
    questionKm: 'តើប្រតិបត្តិការ Bitwise (flags & 0x04) !== 0 ប្រើសម្រាប់ពិនិត្យអ្វីលើ Hardware Register?',
    options: [
      { labelEn: 'Whether bit #2 (value 4 = 0b0100) is set to 1', labelKm: 'ពិនិត្យមើលថា Bit ទី ២ (តម្លៃ 4 = 0b0100) បើកស្មើ 1 ឬទេ' },
      { labelEn: 'Whether the entire register equals 4', labelKm: 'ពិនិត្យថា Register ទាំងមូលស្មើ 4' },
      { labelEn: 'Clears bit #2 to 0 permanently', labelKm: 'លុប Bit ទី ២ ឱ្យស្មើ 0' },
      { labelEn: 'Shifts all bits left by 4 positions', labelKm: 'រំកិល Bit ទាំងអស់ទៅឆ្វេង ៤ ខ្ទង់' },
    ],
    correctIndex: 0,
    explanationEn: 'Bitwise AND with a single-bit mask (0x04 = 00000100) isolates bit index 2 without disturbing any other register bits.',
    explanationKm: 'ការប្រើ Bitwise AND ជាមួយ Mask 0x04 (00000100) ច្រោះយកតែ Bit ទី ២ មកពិនិត្យ ដោយមិនប៉ះពាល់ Bit ផ្សេងទៀតឡើយ។',
    linkedTool: 'base',
  },

  // 8. Network Engineering (networking)
  {
    id: 'net-1',
    trackId: 'networking',
    difficulty: 'foundations',
    questionEn: 'How many usable host IPv4 addresses exist inside a /24 subnet (255.255.255.0)?',
    questionKm: 'តើមានអាសយដ្ឋាន IPv4 សម្រាប់ Host ប្រើប្រាស់បានចំនួនប៉ុន្មានក្នុងបណ្តាញ /24 (255.255.255.0)?',
    options: [
      { labelEn: '256', labelKm: '256' },
      { labelEn: '254', labelKm: '254' },
      { labelEn: '252', labelKm: '252' },
      { labelEn: '128', labelKm: '128' },
    ],
    correctIndex: 1,
    explanationEn: 'A /24 has 2^(32-24) = 256 addresses. Subtract 2 for the network address (.0) and broadcast address (.255), leaving 254 usable hosts.',
    explanationKm: 'បណ្តាញ /24 មាន 2^8 = 256 អាសយដ្ឋាន។ ដក ២ ចេញ (Network .0 និង Broadcast .255) នៅសល់ 254 Host អាចប្រើបាន។',
    linkedTool: 'chmod-subnet',
  },
  {
    id: 'net-2',
    trackId: 'networking',
    difficulty: 'intermediate',
    questionEn: 'Which subnet mask corresponds to CIDR prefix /26?',
    questionKm: 'តើ Subnet Mask មួយណាដែលត្រូវគ្នានឹង CIDR /26?',
    options: [
      { labelEn: '255.255.255.128', labelKm: '255.255.255.128' },
      { labelEn: '255.255.255.192', labelKm: '255.255.255.192' },
      { labelEn: '255.255.255.224', labelKm: '255.255.255.224' },
      { labelEn: '255.255.255.240', labelKm: '255.255.255.240' },
    ],
    correctIndex: 1,
    explanationEn: '/26 uses 2 host bits in the final octet (11000000 = 128 + 64 = 192), yielding 64 total addresses (62 usable hosts).',
    explanationKm: '/26 ប្រើ 2 Bit ក្នុង Octet ចុងក្រោយ (11000000 = 128 + 64 = 192) ដែលផ្តល់ 64 អាសយដ្ឋានសរុប (62 ប្រើបាន)។',
    linkedTool: 'chmod-subnet',
  },
  {
    id: 'net-3',
    trackId: 'networking',
    difficulty: 'advanced',
    questionEn: 'What distinguishes TCP from UDP in transport-layer networking?',
    questionKm: 'តើអ្វីជាភាពខុសគ្នាសំខាន់រវាង TCP និង UDP នៅស្រទាប់ Transport Layer?',
    options: [
      { labelEn: 'TCP guarantees ordered, reliable delivery via handshake & ACK; UDP is connectionless low-overhead', labelKm: 'TCP ធានាលំដាប់ និងភាពទុកចិត្តបានតាម Handshake/ACK ចំណែក UDP លឿន មិនបង្កើត Connection' },
      { labelEn: 'UDP encrypts packets automatically while TCP cannot', labelKm: 'UDP អ៊ិនគ្រីបកញ្ចប់ទិន្នន័យស្វ័យប្រវត្តិ ចំណែក TCP មិនអាច' },
      { labelEn: 'TCP only works over Wi-Fi while UDP only works over Ethernet', labelKm: 'TCP ប្រើតែលើ Wi-Fi ចំណែក UDP ប្រើតែលើខ្សែ' },
      { labelEn: 'UDP supports larger IPv4 headers than TCP', labelKm: 'UDP មាន Header ធំជាង TCP' },
    ],
    correctIndex: 0,
    explanationEn: 'TCP powers HTTP/SSH/DB where reliability matters; UDP powers DNS, VoIP, gaming, and QUIC/HTTP3 where low latency matters.',
    explanationKm: 'TCP ប្រើសម្រាប់ HTTP/SSH/DB ដែលទាមទារភាពត្រឹមត្រូវ ១០០% រីឯ UDP ប្រើសម្រាប់ DNS, VoIP និងហ្គេមអនឡាញដែលទាមទារល្បឿនលឿន។',
  },

  // 9. QA & Test Automation (qa-testing)
  {
    id: 'qa-1',
    trackId: 'qa-testing',
    difficulty: 'foundations',
    questionEn: 'In the Testing Pyramid, which test type should make up the LARGEST share of the suite?',
    questionKm: 'ក្នុងពីរ៉ាមីតការធ្វើតេស្ត (Testing Pyramid) តើប្រភេទតេស្តមួយណាគួរមានចំនួនច្រើនជាងគេ?',
    options: [
      { labelEn: 'Manual exploratory tests', labelKm: 'តេស្តដោយដៃ' },
      { labelEn: 'End-to-end browser tests', labelKm: 'តេស្ត End-to-End លើ Browser' },
      { labelEn: 'Fast isolated unit tests', labelKm: 'Unit Tests ដែលរត់លឿន និងឯករាជ្យ' },
      { labelEn: 'Production outage drills', labelKm: 'ការសាកល្បងគាំងប្រព័ន្ធផ្ទាល់' },
    ],
    correctIndex: 2,
    explanationEn: 'Unit tests run in milliseconds, pinpoint defects accurately, and are cheap to maintain compared to slow end-to-end UI tests.',
    explanationKm: 'Unit Tests រត់លឿនក្នុងកម្រិតមិល្លីវិនាទី ងាយរកកំហុសជាក់លាក់ និងចំណាយតិចក្នុងការថែទាំ។',
  },
  {
    id: 'qa-2',
    trackId: 'qa-testing',
    difficulty: 'intermediate',
    questionEn: 'A regex validates an age input of 1–120. Which boundary values should a QA engineer ALWAYS test?',
    questionKm: 'សម្រាប់ការផ្ទៀងផ្ទាត់អាយុ 1–120 តើតម្លៃព្រំដែន (Boundary Values) មួយណាដែល QA ត្រូវតែតេស្តជានិច្ច?',
    options: [
      { labelEn: 'Only 25 and 50', labelKm: 'តែ 25 និង 50 ប៉ុណ្ណោះ' },
      { labelEn: '0, 1, 120, and 121', labelKm: '0, 1, 120 និង 121' },
      { labelEn: '10, 20, and 30', labelKm: '10, 20 និង 30' },
      { labelEn: 'Only negative numbers', labelKm: 'តែលេខអវិជ្ជមាន' },
    ],
    correctIndex: 1,
    explanationEn: 'Most off-by-one defects hide directly on valid/invalid boundaries (min-1, min, max, max+1).',
    explanationKm: 'កំហុស Off-by-one ភាគច្រើនកើតឡើងនៅចំណុចព្រំដែនផ្ទាល់ (min-1, min, max, max+1)។',
    linkedTool: 'regex',
  },
  {
    id: 'qa-3',
    trackId: 'qa-testing',
    difficulty: 'advanced',
    questionEn: 'What causes "flaky" Playwright/Selenium tests most often in CI pipelines?',
    questionKm: 'តើអ្វីជាមូលហេតុញឹកញាប់បំផុតដែលធ្វើឱ្យតេស្ត Playwright/Selenium ឡើងចុះមិនទៀងទាត់ (Flaky) ក្នុង CI?',
    options: [
      { labelEn: 'Fixed sleep() timers instead of waiting for explicit UI/network state', labelKm: 'ប្រើ sleep() កំណត់ថេរ ជំនួសឱ្យការរង់ចាំស្ថានភាព UI/Network ជាក់ស្តែង' },
      { labelEn: 'Using semantic ARIA roles as locators', labelKm: 'ប្រើ ARIA Roles ជា Locator' },
      { labelEn: 'Running tests in headless Chromium', labelKm: 'ដំណើរការក្នុង Headless Chromium' },
      { labelEn: 'Writing assertions with strict equality', labelKm: 'សរសេរ Assertion តឹងរ៉ឹង' },
    ],
    correctIndex: 0,
    explanationEn: 'Hard-coded waits fail when CI runners run slightly slower than local laptops. Always await assertions or deterministic network/DOM states.',
    explanationKm: 'ការប្រើ sleep() ថេរងាយបរាជ័យពេលម៉ាស៊ីន CI ដើរយឺតជាងកុំព្យូទ័រផ្ទាល់ខ្លួន។ គួររង់ចាំស្ថានភាព DOM ឬ Network ពិតប្រាកដ។',
  },

  // 10. Game Dev & 3D Graphics (graphics-game)
  {
    id: 'gfx-1',
    trackId: 'graphics-game',
    difficulty: 'foundations',
    questionEn: 'Why must game physics & movement multiply velocity by deltaTime (dt)?',
    questionKm: 'ហេតុអ្វីបានជាហ្គេមត្រូវគុណល្បឿន (Velocity) ជាមួយ deltaTime (dt)?',
    options: [
      { labelEn: 'So objects move at consistent real-world speed across 30Hz, 60Hz, and 144Hz monitors', labelKm: 'ដើម្បីឱ្យវត្ថុផ្លាស់ទីក្នុងល្បឿនពិតស្មើគ្នាលើអេក្រង់ 30Hz, 60Hz និង 144Hz' },
      { labelEn: 'To increase GPU texture resolution automatically', labelKm: 'ដើម្បីបង្កើនគុណភាពរូបភាព GPU ស្វ័យប្រវត្តិ' },
      { labelEn: 'To eliminate floating-point arithmetic', labelKm: 'ដើម្បីលុបបំបាត់លេខទសភាគ' },
      { labelEn: 'To prevent keyboard input buffering', labelKm: 'ដើម្បីការពារ Keyboard Input Buffering' },
    ],
    correctIndex: 0,
    explanationEn: 'Without deltaTime, players on 144 FPS screens move 2.4× faster than players on 60 FPS screens.',
    explanationKm: 'បើគ្មាន deltaTime អ្នកលេងលើអេក្រង់ 144 FPS នឹងដើរលឿនជាងអ្នកលេង 60 FPS រហូតដល់ 2.4 ដង។',
  },
  {
    id: 'gfx-2',
    trackId: 'graphics-game',
    difficulty: 'intermediate',
    questionEn: 'In 3D rendering, what does the dot product between a surface normal and the light direction compute?',
    questionKm: 'ក្នុង 3D Graphics តើ Dot Product រវាង Surface Normal និងទិសដៅពន្លឺគណនាអ្វី?',
    options: [
      { labelEn: 'Diffuse lighting intensity (how directly the surface faces the light)', labelKm: 'កម្រិតពន្លឺ Diffuse (តើផ្ទៃនោះបែរមុខចំប្រភពពន្លឺប៉ុណ្ណា)' },
      { labelEn: 'The triangle vertex color alpha channel', labelKm: 'តម្លៃថ្លានៃពណ៌ Vertex' },
      { labelEn: 'Audio stereo panning', labelKm: 'ទិសដៅសំឡេង Stereo' },
      { labelEn: 'Texture mipmap compression ratio', labelKm: 'អត្រាបង្រួមរូបភាព Texture' },
    ],
    correctIndex: 0,
    explanationEn: 'For unit vectors, dot(N, L) = cos(theta): 1 when facing directly toward light, 0 at grazing angle, clamped at 0 when facing away (Lambertian shading).',
    explanationKm: 'សម្រាប់ Unit Vectors: dot(N, L) = cos(θ) ដែលស្មើ 1 ពេលបែរចំពន្លឺ និង 0 ពេលបែរខ្នងដាក់ពន្លឺ (Lambertian Shading)។',
  },
  {
    id: 'gfx-3',
    trackId: 'graphics-game',
    difficulty: 'advanced',
    questionEn: 'What problem do Quaternions solve better than Euler angles for 3D camera/bone rotations?',
    questionKm: 'តើ Quaternions ដោះស្រាយបញ្ហាអ្វីបានល្អជាង Euler Angles ក្នុងការបង្វិល 3D?',
    options: [
      { labelEn: 'Gimbal lock and jerky interpolation paths', labelKm: 'Gimbal Lock និងការបង្វិលរអាក់រអួល (Interpolation)' },
      { labelEn: 'Network packet loss in multiplayer', labelKm: 'ការបាត់កញ្ចប់ទិន្នន័យលើបណ្តាញ' },
      { labelEn: 'Shader compilation syntax errors', labelKm: 'កំហុសកូដ Shader' },
      { labelEn: 'Z-buffer depth precision at far clip planes', labelKm: 'ភាពត្រឹមត្រូវ Z-buffer នៅចម្ងាយឆ្ងាយ' },
    ],
    correctIndex: 0,
    explanationEn: 'Quaternions represent 3D rotations smoothly in 4D without gimbal lock singularities, enabling smooth SLERP blending for animations.',
    explanationKm: 'Quaternions តំណាងការបង្វិល 3D ដោយរលូន គ្មានបញ្ហា Gimbal Lock និងអាចប្រើ SLERP សម្រាប់ចលនា Animation រលោង។',
  },

  // 11. Product Management & UI/UX Engineering (product-ux)
  {
    id: 'ux-1',
    trackId: 'product-ux',
    difficulty: 'foundations',
    questionEn: 'What is the minimum WCAG AA contrast ratio required for normal body text against its background?',
    questionKm: 'តើអត្រា Contrast អប្បបរមា WCAG AA សម្រាប់អត្ថបទធម្មតាធៀបនឹងផ្ទៃខាងក្រោយគឺប៉ុន្មាន?',
    options: [
      { labelEn: '2.0 : 1', labelKm: '2.0 : 1' },
      { labelEn: '3.0 : 1', labelKm: '3.0 : 1' },
      { labelEn: '4.5 : 1', labelKm: '4.5 : 1' },
      { labelEn: '12.0 : 1', labelKm: '12.0 : 1' },
    ],
    correctIndex: 2,
    explanationEn: 'WCAG AA mandates 4.5:1 for normal text and 3:1 for large text (18pt+/24px+) so content stays readable for low-vision users.',
    explanationKm: 'WCAG AA តម្រូវយ៉ាងតិច 4.5:1 សម្រាប់អត្ថបទធម្មតា និង 3:1 សម្រាប់អក្សរធំ ដើម្បីឱ្យងាយអានគ្រប់អ្នកប្រើប្រាស់។',
  },
  {
    id: 'ux-2',
    trackId: 'product-ux',
    difficulty: 'intermediate',
    questionEn: 'When analyzing an onboarding funnel with SQL, what does a sharp drop between Step 2 and Step 3 indicate?',
    questionKm: 'ពេលវិភាគ Funnel អ្នកប្រើដោយ SQL តើការធ្លាក់ចុះខ្លាំងរវាងជំហានទី ២ និងទី ៣ បង្ហាញពីអ្វី?',
    options: [
      { labelEn: 'A usability, performance, or trust friction point in Step 2 -> 3 to investigate', labelKm: 'ចំណុចរាំងស្ទះលើ UX, ល្បឿន ឬទំនុកចិត្តត្រង់ជំហានទី ២ ទៅ ៣ ដែលត្រូវកែលម្អ' },
      { labelEn: 'The database server ran out of disk space automatically', labelKm: 'Database អស់ទំហំ Disk ដោយស្វ័យប្រវត្តិ' },
      { labelEn: 'All users completed onboarding early', labelKm: 'អ្នកប្រើទាំងអស់បញ្ចប់មុនកំណត់' },
      { labelEn: 'The SQL GROUP BY clause should be deleted', labelKm: 'គួរលុប GROUP BY ចោល' },
    ],
    correctIndex: 0,
    explanationEn: 'Funnel analytics quantifies exactly where users abandon a flow so product teams prioritize the highest-impact UX fixes instead of guessing.',
    explanationKm: 'Funnel Analytics បង្ហាញច្បាស់កន្លែងដែលអ្នកប្រើបោះបង់ ជួយឱ្យក្រុមផលិតផលដោះស្រាយបញ្ហាបានចំគោលដៅ។',
    linkedTool: 'sql',
  },
  {
    id: 'ux-3',
    trackId: 'product-ux',
    difficulty: 'advanced',
    questionEn: 'In a design system, why define semantic tokens (e.g., --color-surface-primary) instead of raw hex codes?',
    questionKm: 'ក្នុង Design System ហេតុអ្វីបានជាត្រូវកំណត់ Semantic Tokens ជំនួសឱ្យការសរសេរលេខពណ៌ Hex ផ្ទាល់?',
    options: [
      { labelEn: 'To enable safe theming (dark/light/high-contrast) and consistent updates across every component', labelKm: 'ដើម្បីប្តូរ Theme (ងងឹត/ភ្លឺ) និងកែពណ៌គ្រប់ Component ទាំងអស់បានងាយ និងឯកភាពគ្នា' },
      { labelEn: 'Because browsers cannot parse hex codes in CSS3', labelKm: 'ព្រោះ Browser មិនស្គាល់ Hex Code' },
      { labelEn: 'To increase JavaScript bundle size for caching', labelKm: 'ដើម្បីបង្កើនទំហំកូដ JS' },
      { labelEn: 'To hide colors from search engine crawlers', labelKm: 'ដើម្បីលាក់ពណ៌ពី Google Bot' },
    ],
    correctIndex: 0,
    explanationEn: 'Semantic tokens decouple intent (surface, danger, accent) from literal palette values so dark/light/brand modes stay cohesive.',
    explanationKm: 'Semantic Tokens បំបែកតួនាទីពណ៌ចេញពីតម្លៃពណ៌ពិត ធ្វើឱ្យការប្តូរ Theme ងងឹត/ភ្លឺមានភាពស៊ីសង្វាក់គ្នាគ្រប់ទំព័រ។',
    linkedTool: 'json',
  },

  // 12. AI, NLP & GenAI Engineering (nlp-genai)
  {
    id: 'ai-1',
    trackId: 'nlp-genai',
    difficulty: 'foundations',
    questionEn: 'What does RAG (Retrieval-Augmented Generation) do to reduce LLM hallucinations?',
    questionKm: 'តើ RAG (Retrieval-Augmented Generation) ធ្វើអ្វីដើម្បីកាត់បន្ថយការឆ្លើយប្រឌិត (Hallucination) របស់ LLM?',
    options: [
      { labelEn: 'Retrieves relevant verified documents and injects them into the prompt context before generation', labelKm: 'ស្វែងរកឯកសារពិតពាក់ព័ន្ធ ហើយបញ្ចូលទៅក្នុង Prompt Context មុនឱ្យ AI ឆ្លើយ' },
      { labelEn: 'Randomly sets temperature to 2.0 on every query', labelKm: 'ដំឡើង Temperature ដល់ 2.0 រាល់ពេលសួរ' },
      { labelEn: 'Removes the attention mechanism from transformers', labelKm: 'ដក Attention Mechanism ចេញ' },
      { labelEn: 'Compresses images into ASCII art', labelKm: 'បម្លែងរូបភាពទៅជាអក្សរ ASCII' },
    ],
    correctIndex: 0,
    explanationEn: 'Grounding answers in retrieved source chunks keeps responses factual, up-to-date, and citable without retraining model weights.',
    explanationKm: 'ការភ្ជាប់ឯកសារពិតចូលទៅក្នុង Prompt ជួយឱ្យ AI ឆ្លើយត្រូវតាមការពិត និងអាចយោងប្រភពបាន ដោយមិនបាច់ Train Model ថ្មី។',
  },
  {
    id: 'ai-2',
    trackId: 'nlp-genai',
    difficulty: 'intermediate',
    questionEn: 'When calling an LLM for structured JSON output, why must your backend still validate the response schema?',
    questionKm: 'នៅពេលឱ្យ LLM បញ្ចេញទិន្នន័យជា JSON ហេតុអ្វីបានជា Backend នៅតែត្រូវផ្ទៀងផ្ទាត់ Schema?',
    options: [
      { labelEn: 'Models are probabilistic and can still emit missing fields, wrong types, or extra prose', labelKm: 'ព្រោះ Model ដំណើរការតាមប្រូបាប៊ីលីតេ ហើយអាចខ្វះ Field ឬខុសប្រភេទទិន្នន័យ' },
      { labelEn: 'Because JSON.parse always corrupts UTF-8 strings', labelKm: 'ព្រោះ JSON.parse ធ្វើឱ្យខូចអក្សរ UTF-8' },
      { labelEn: 'Because HTTP requires XML instead of JSON', labelKm: 'ព្រោះ HTTP ទាមទារ XML' },
      { labelEn: 'To turn off TLS encryption on API responses', labelKm: 'ដើម្បីបិទ TLS លើ API' },
    ],
    correctIndex: 0,
    explanationEn: 'Always enforce runtime validation (e.g., Zod/Pydantic) and safe fallback retries before persisting or acting on LLM outputs.',
    explanationKm: 'ត្រូវតែប្រើ Schema Validator (ដូចជា Zod ឬ Pydantic) មុននឹងយកទិន្នន័យពី AI ទៅរក្សាទុក ឬដំណើរការបន្ត។',
    linkedTool: 'json',
  },
  {
    id: 'ai-3',
    trackId: 'nlp-genai',
    difficulty: 'advanced',
    questionEn: 'Which defense specifically mitigates Prompt Injection attacks in an LLM agent that reads external web pages?',
    questionKm: 'តើវិធីការពារមួយណាដែលកាត់បន្ថយការវាយប្រហារ Prompt Injection ពេល AI Agent អានទំព័រវេបខាងក្រៅ?',
    options: [
      { labelEn: 'Giving the agent unrestricted shell and database write permissions', labelKm: 'ផ្តល់សិទ្ធិ Shell និង Database ទាំងស្រុងឱ្យ AI Agent' },
      { labelEn: 'Strict privilege separation, treating external text as untrusted data, and explicit human approval for sensitive tools', labelKm: 'បំបែកសិទ្ធិតឹងរ៉ឹង ចាត់ទុកអត្ថបទខាងក្រៅជាទិន្នន័យមិនទុកចិត្ត និងសុំការអនុញ្ញាតមុនប្រើ Tool សំខាន់' },
      { labelEn: 'Encoding the system prompt in Base64', labelKm: 'បម្លែង System Prompt ទៅជា Base64' },
      { labelEn: 'Increasing max output tokens to 100,000', labelKm: 'បង្កើន Max Tokens ដល់ 100,000' },
    ],
    correctIndex: 1,
    explanationEn: 'No prompt filter is 100% airtight. Least-privilege tool permissions and human-in-the-loop approvals stop injected instructions from causing harm.',
    explanationKm: 'គ្មានតម្រង Prompt ណាការពារបាន ១០០% ទេ។ ការកំណត់សិទ្ធិតិចបំផុត (Least Privilege) និងការអនុញ្ញាតពីមនុស្ស ទើបទប់ស្កាត់ហានិភ័យពិតបាន។',
    linkedTool: 'cron-hash',
  },
];

function createSeededRandom(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function shuffleDeterministically<T>(items: T[], seed?: number): T[] {
  const copy = [...items];
  const rand = seed !== undefined ? createSeededRandom(seed) : Math.random;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getQuizQuestions(config: QuizSelectionConfig): CsQuizQuestion[] {
  let pool = CS_QUIZ_BANK.filter((q) => {
    if (config.trackId !== 'all' && q.trackId !== config.trackId) return false;
    if (config.difficulty !== 'all' && q.difficulty !== config.difficulty) return false;
    return true;
  });

  if (pool.length === 0) return [];

  pool = shuffleDeterministically(pool, config.seed);
  const limit = Math.max(1, Math.min(config.count, pool.length));
  return pool.slice(0, limit);
}

export function scoreQuizAttempt(
  questions: CsQuizQuestion[],
  answers: Record<string, number>
): QuizScoreResult {
  const totalCount = questions.length;
  let correctCount = 0;
  const trackMap = new Map<CsTrackId, { correct: number; total: number }>();
  const missedToolSet = new Set<CsToolTabId>();
  const missedQuestionIds: string[] = [];

  for (const q of questions) {
    const chosen = answers[q.id];
    const isCorrect = chosen === q.correctIndex;
    if (isCorrect) {
      correctCount += 1;
    } else {
      missedQuestionIds.push(q.id);
      if (q.linkedTool) missedToolSet.add(q.linkedTool);
    }

    const entry = trackMap.get(q.trackId) ?? { correct: 0, total: 0 };
    entry.total += 1;
    if (isCorrect) entry.correct += 1;
    trackMap.set(q.trackId, entry);
  }

  const scorePct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const tier: ReadinessTier =
    scorePct >= 80 ? 'ready' : scorePct >= 55 ? 'developing' : 'building';

  const byTrack: TrackScoreBreakdown[] = Array.from(trackMap.entries())
    .map(([trackId, stats]) => ({
      trackId,
      correct: stats.correct,
      total: stats.total,
      pct: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    }))
    .sort((a, b) => b.pct - a.pct);

  return {
    correctCount,
    totalCount,
    scorePct,
    tier,
    byTrack,
    missedTools: Array.from(missedToolSet),
    missedQuestionIds,
  };
}

export function getBestScoreByTrack(
  history: QuizAttemptRecord[]
): Partial<Record<CsTrackId | 'all', number>> {
  const best: Partial<Record<CsTrackId | 'all', number>> = {};
  for (const item of history) {
    const prev = best[item.trackId];
    if (prev === undefined || item.scorePct > prev) {
      best[item.trackId] = item.scorePct;
    }
  }
  return best;
}

export function getReadinessTierCopy(
  tier: ReadinessTier,
  lang: 'en' | 'km'
): { title: string; advice: string } {
  if (tier === 'ready') {
    return lang === 'km'
      ? {
          title: 'ត្រៀមរួចរាល់សម្រាប់ការងារ (Job-Ready)',
          advice: 'មូលដ្ឋានគ្រឹះរបស់អ្នករឹងមាំខ្លាំង។ បន្តបង្កើតគម្រោង Portfolio និងអនុវត្តសម្ភាសន៍បច្ចេកទេសស៊ីជម្រៅ។',
        }
      : {
          title: 'Strong Role Readiness',
          advice: 'Your CS fundamentals are solid. Focus on shipping portfolio projects and practicing mock system/coding interviews.',
        };
  }
  if (tier === 'developing') {
    return lang === 'km'
      ? {
          title: 'កំពុងរីកចម្រើន (Developing)',
          advice: 'អ្នកយល់គោលគំនិតសំខាន់ៗបានល្អ។ សូមអនុវត្តឧបករណ៍ដែលបានណែនាំខាងក្រោមដើម្បីបំពេញចំណុចខ្វះខាត។',
        }
      : {
          title: 'Developing Readiness',
          advice: 'You have good core intuition. Use the recommended interactive CS tools below to strengthen the missed areas.',
        };
  }
  return lang === 'km'
    ? {
        title: 'កំពុងសាងសង់មូលដ្ឋាន (Building Foundations)',
        advice: 'សូមអានការពន្យល់នីមួយៗឡើងវិញ មើលសៀវភៅ PDF មគ្គុទ្ទេសក៍ និងសាកល្បងអនុវត្តឧបករណ៍ CS ផ្ទាល់។',
      }
    : {
        title: 'Building Foundations',
        advice: 'Review every explanation below, revisit the linked CS career guide sections, and practice hands-on in the toolkit.',
      };
}
