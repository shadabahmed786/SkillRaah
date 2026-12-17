-- ============================================================================
-- SkillRaah (featuring NSCT Preparation) - Seed Data
-- Includes:
--   1. Roles (student, reviewer, admin)
--   2. All 10 Supported Computing Degree Programmes
--   3. All 10 Common Computing Core Courses (10% each of Common Core)
--   4. Official 5-Criterion Part B Rubric (20 / 25 / 25 / 20 / 10)
--   5. Clearly labeled Demo Content (Topics, Notes, MCQs, Scenarios, Mock Exam)
-- NOTE: Programme-specific domain courses are NOT invented here. Import them
--       via the Admin Panel from the official HEC NSCT framework.
-- ============================================================================

-- 1. ROLES
INSERT INTO public.roles (name, description) VALUES
  ('student', 'Registered student preparing for NSCT'),
  ('reviewer', 'Authorized academic reviewer for MCQs and Part B manual evaluation'),
  ('admin', 'Platform administrator with full content and user management access')
ON CONFLICT (name) DO NOTHING;

-- 2. UNIVERSITIES (Sample Pakistani Universities)
INSERT INTO public.universities (name, short_name, city, province) VALUES
  ('National University of Sciences and Technology', 'NUST', 'Islamabad', 'ICT'),
  ('National University of Computer and Emerging Sciences', 'FAST-NUCES', 'Islamabad', 'ICT'),
  ('COMSATS University Islamabad', 'CUI', 'Islamabad', 'ICT'),
  ('University of Engineering and Technology, Lahore', 'UET Lahore', 'Lahore', 'Punjab'),
  ('University of the Punjab (PUCIT)', 'PUCIT', 'Lahore', 'Punjab'),
  ('Lahore University of Management Sciences', 'LUMS', 'Lahore', 'Punjab'),
  ('NED University of Engineering and Technology', 'NEDUET', 'Karachi', 'Sindh'),
  ('Institute of Business Administration, Karachi', 'IBA Karachi', 'Karachi', 'Sindh'),
  ('Ghulam Ishaq Khan Institute of Engineering Sciences and Technology', 'GIKI', 'Swabi', 'KP'),
  ('Pakistan Institute of Engineering and Applied Sciences', 'PIEAS', 'Islamabad', 'ICT'),
  ('University of Peshawar', 'UoP', 'Peshawar', 'KP'),
  ('Balochistan University of Information Technology, Engineering and Management Sciences', 'BUITEMS', 'Quetta', 'Balochistan')
ON CONFLICT (name) DO NOTHING;

-- 3. ALL 10 SUPPORTED DEGREE PROGRAMMES
INSERT INTO public.programmes (code, name, slug, description, part_a_common_weight, part_a_domain_weight, display_order) VALUES
  ('BSCS', 'BS Computer Science', 'bs-computer-science', 'Core theoretical and practical foundations of computing, algorithms, systems, and software.', 75, 25, 1),
  ('BSSE', 'BS Software Engineering', 'bs-software-engineering', 'Systematic design, architecture, verification, quality assurance, and lifecycle management of software systems.', 75, 25, 2),
  ('BSAI', 'BS Artificial Intelligence', 'bs-artificial-intelligence', 'Foundations of machine learning, intelligent agents, reasoning, perception, and computational intelligence.', 75, 25, 3),
  ('BSDS', 'BS Data Science', 'bs-data-science', 'Statistical modeling, data engineering, analytics, visualization, and large-scale data processing.', 75, 25, 4),
  ('BSCYS', 'BS Cyber Security', 'bs-cyber-security', 'Information assurance, cryptography, network defense, digital forensics, and secure systems engineering.', 75, 25, 5),
  ('BSBI', 'BS Bioinformatics', 'bs-bioinformatics', 'Computational modeling, biological sequence analysis, genomics data management, and algorithmic biology.', 75, 25, 6),
  ('BSIS', 'BS Information Systems', 'bs-information-systems', 'Enterprise information architecture, business process systems, governance, and decision support systems.', 75, 25, 7),
  ('BSMG', 'BS Multimedia and Gaming', 'bs-multimedia-and-gaming', 'Interactive media engineering, computer graphics, game architecture, audio-visual computing, and HCI.', 75, 25, 8),
  ('BSIT', 'BS Information Technology', 'bs-information-technology', 'IT infrastructure, systems administration, web technologies, enterprise networking, and service delivery.', 75, 25, 9),
  ('BSCE', 'BS Computer Engineering', 'bs-computer-engineering', 'Hardware-software co-design, computer architecture, embedded systems, digital logic, and systems engineering.', 75, 25, 10)
ON CONFLICT (code) DO NOTHING;

-- 4. ALL 10 COMMON COMPUTING CORE COURSES (10% EACH OF COMMON CORE)
INSERT INTO public.courses (code, title, slug, category, description, weight_percentage, display_order) VALUES
  ('CC-PF', 'Programming Fundamentals', 'programming-fundamentals', 'common_core', 'Problem solving, control structures, functions, arrays, pointers, memory fundamentals, and file I/O.', 10.00, 1),
  ('CC-OOP', 'Object-Oriented Programming', 'object-oriented-programming', 'common_core', 'Classes, encapsulation, inheritance, polymorphism, abstraction, templates/generics, and exception handling.', 10.00, 2),
  ('CC-DB', 'Database Systems', 'database-systems', 'common_core', 'Relational model, ER modeling, SQL, normalization, indexing, transactions, concurrency control, and recovery.', 10.00, 3),
  ('CC-DS', 'Data Structures', 'data-structures', 'common_core', 'Linear and non-linear structures: linked lists, stacks, queues, trees, heaps, hash tables, and graphs.', 10.00, 4),
  ('CC-IS', 'Information Security', 'information-security', 'common_core', 'CIA triad, symmetric and asymmetric cryptography, authentication, access control, and threat modeling.', 10.00, 5),
  ('CC-AI', 'Artificial Intelligence', 'artificial-intelligence', 'common_core', 'Search algorithms, heuristic problem solving, knowledge representation, logic, and introductory ML concepts.', 10.00, 6),
  ('CC-CN', 'Computer Networks', 'computer-networks', 'common_core', 'OSI and TCP/IP models, routing, switching, transport protocols, DNS, HTTP, and congestion control.', 10.00, 7),
  ('CC-SE', 'Software Engineering', 'software-engineering', 'common_core', 'SDLC models, requirements engineering, UML modeling, software architecture, testing, and maintenance.', 10.00, 8),
  ('CC-OS', 'Operating Systems', 'operating-systems', 'common_core', 'Processes, threads, CPU scheduling, synchronization, deadlocks, virtual memory, paging, and file systems.', 10.00, 9),
  ('CC-AA', 'Analysis of Algorithms', 'analysis-of-algorithms', 'common_core', 'Asymptotic complexity, recurrences, divide and conquer, greedy, dynamic programming, graph algorithms, and NP-completeness.', 10.00, 10)
ON CONFLICT (code) DO NOTHING;

-- Link all 10 Common Computing Core courses to every one of the 10 programmes
INSERT INTO public.programme_courses (programme_id, course_id, course_type, weight_percentage, display_order)
SELECT p.id, c.id, 'common_core', c.weight_percentage, c.display_order
FROM public.programmes p
CROSS JOIN public.courses c
WHERE c.category = 'common_core'
ON CONFLICT (programme_id, course_id) DO NOTHING;

-- 5. DEFAULT SYLLABUS VERSIONS (Placeholders ready for official domain imports)
INSERT INTO public.syllabus_versions (programme_id, version_code, title, effective_year, notes, is_current)
SELECT id, 'v1.0', name || ' - NSCT Preparation Syllabus (Common Core Seeded)', 2027,
       'Includes all 10 Common Computing Core courses. Import official domain-specific courses via Admin Panel.', TRUE
FROM public.programmes
ON CONFLICT (programme_id, version_code) DO NOTHING;

-- 6. OFFICIAL PART B DEFAULT EVALUATION RUBRIC (TOTAL = 100)
INSERT INTO public.scenario_rubrics (scenario_id, version_name, criterion_key, criterion_title, description, max_score, display_order, is_default)
SELECT NULL, 'NSCT Official Rubric v1', v.criterion_key, v.criterion_title, v.description, v.max_score, v.display_order, TRUE
FROM (VALUES
  ('knowledge_application', 'Knowledge Application and Abstraction', 'Applies core computing concepts accurately and abstracts domain details cleanly into structured specifications.', 20, 1),
  ('problem_identification', 'Problem Identification and Formulation', 'Clearly defines the core problem, stakeholders, constraints, assumptions, inputs, and measurable objectives.', 25, 2),
  ('design_evaluation', 'Design and Evaluation', 'Proposes a sound, cohesive technical design with trade-off analysis, edge-case handling, and evaluation criteria.', 25, 3),
  ('tools_techniques_limitations', 'Tools, Techniques and Limitations', 'Selects appropriate computing techniques and tools while explicitly identifying risks, bottlenecks, and limitations.', 20, 4),
  ('prompt_craft_verifiability', 'Prompt Craft and Verifiability', 'Writes clear, unambiguous, structured instructions with concrete acceptance tests and verifiable output formats.', 10, 5)
) AS v(criterion_key, criterion_title, description, max_score, display_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.scenario_rubrics WHERE scenario_id IS NULL AND criterion_key = v.criterion_key
);

-- 7. DEMO TOPICS, LEARNING OUTCOMES, STUDY NOTES & RESOURCES (CLEARLY LABELED AS DEMO)
DO $$
DECLARE
  v_pf UUID; v_oop UUID; v_db UUID; v_ds UUID; v_is UUID;
  v_ai UUID; v_cn UUID; v_se UUID; v_os UUID; v_aa UUID;
  v_t_pf UUID; v_t_oop UUID; v_t_db UUID; v_t_ds UUID; v_t_is UUID;
  v_t_ai UUID; v_t_cn UUID; v_t_se UUID; v_t_os UUID; v_t_aa UUID;
  v_q UUID;
  v_exam UUID;
  v_sec_common UUID;
  v_sec_part_b UUID;
  v_scen1 UUID;
  v_scen2 UUID;
BEGIN
  SELECT id INTO v_pf FROM public.courses WHERE code = 'CC-PF';
  SELECT id INTO v_oop FROM public.courses WHERE code = 'CC-OOP';
  SELECT id INTO v_db FROM public.courses WHERE code = 'CC-DB';
  SELECT id INTO v_ds FROM public.courses WHERE code = 'CC-DS';
  SELECT id INTO v_is FROM public.courses WHERE code = 'CC-IS';
  SELECT id INTO v_ai FROM public.courses WHERE code = 'CC-AI';
  SELECT id INTO v_cn FROM public.courses WHERE code = 'CC-CN';
  SELECT id INTO v_se FROM public.courses WHERE code = 'CC-SE';
  SELECT id INTO v_os FROM public.courses WHERE code = 'CC-OS';
  SELECT id INTO v_aa FROM public.courses WHERE code = 'CC-AA';

  -- Topics (1 demo topic per common core course)
  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_pf, 'Control Flow, Functions & Memory Basics', 'control-flow-functions-memory', 'Branching, iteration, parameter passing by value vs reference, stack frames, and recursion fundamentals.', 1, 45, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_pf;

  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_oop, 'Polymorphism, Inheritance & SOLID Principles', 'polymorphism-inheritance-solid', 'Virtual dispatch, interface segregation, Liskov substitution, and composition vs inheritance.', 1, 45, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_oop;

  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_db, 'Normalization & ACID Transactions', 'normalization-acid-transactions', 'Functional dependencies, 1NF through BCNF, isolation levels, locking, and crash recovery.', 1, 50, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_db;

  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_ds, 'Trees, Heaps & Hash Tables', 'trees-heaps-hash-tables', 'Balanced BSTs, binary heaps, collision resolution strategies, and amortized complexity.', 1, 50, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_ds;

  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_is, 'Cryptography & Access Control Models', 'cryptography-access-control', 'Symmetric vs asymmetric encryption, digital signatures, hashing, RBAC, and defense-in-depth.', 1, 40, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_is;

  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_ai, 'Informed & Uninformed Search Strategies', 'search-strategies', 'BFS, DFS, uniform-cost search, A* admissibility and consistency, and adversarial minimax search.', 1, 45, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_ai;

  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_cn, 'TCP/IP Transport Layer & Congestion Control', 'tcp-ip-transport-congestion', 'Three-way handshake, flow control, sliding windows, slow start, and UDP vs TCP trade-offs.', 1, 45, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_cn;

  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_se, 'Requirements Engineering & Software Testing', 'requirements-testing', 'Functional vs non-functional requirements, black-box and white-box testing, and regression strategy.', 1, 40, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_se;

  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_os, 'CPU Scheduling, Deadlocks & Virtual Memory', 'scheduling-deadlocks-virtual-memory', 'Preemptive scheduling, Coffman deadlock conditions, demand paging, and page replacement.', 1, 55, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_os;

  INSERT INTO public.topics (course_id, title, slug, summary, display_order, estimated_minutes, is_demo_content)
  VALUES (v_aa, 'Asymptotic Analysis & Dynamic Programming', 'asymptotic-analysis-dp', 'Master theorem, optimal substructure, overlapping subproblems, and greedy vs DP trade-offs.', 1, 55, TRUE)
  ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_t_aa;

  -- Sample Learning Outcomes
  INSERT INTO public.learning_outcomes (topic_id, code, description, cognitive_level, display_order)
  SELECT v_t_db, 'DB-LO1', 'Decompose a relation into 3NF and BCNF while preserving lossless join properties.', 'Apply', 1
  WHERE NOT EXISTS (SELECT 1 FROM public.learning_outcomes WHERE topic_id = v_t_db AND code = 'DB-LO1');

  INSERT INTO public.learning_outcomes (topic_id, code, description, cognitive_level, display_order)
  SELECT v_t_os, 'OS-LO1', 'Analyze deadlock prevention and avoidance strategies using the four Coffman conditions.', 'Analyze', 1
  WHERE NOT EXISTS (SELECT 1 FROM public.learning_outcomes WHERE topic_id = v_t_os AND code = 'OS-LO1');

  INSERT INTO public.learning_outcomes (topic_id, code, description, cognitive_level, display_order)
  SELECT v_t_aa, 'AA-LO1', 'Evaluate time and space complexities of divide-and-conquer recurrences using the Master Theorem.', 'Evaluate', 1
  WHERE NOT EXISTS (SELECT 1 FROM public.learning_outcomes WHERE topic_id = v_t_aa AND code = 'AA-LO1');

  -- Sample Study Notes (Demo)
  INSERT INTO public.learning_notes (topic_id, title, content_markdown, is_published, is_demo_content)
  SELECT v_t_db, '[Demo Note] Normalization & ACID Quick Reference',
    E'## Functional Dependencies & Normal Forms\n\n- **1NF:** Atomic attribute values; no repeating groups.\n- **2NF:** In 1NF and no partial dependency of a non-prime attribute on part of a candidate key.\n- **3NF:** In 2NF and no transitive dependency of a non-prime attribute on a candidate key.\n- **BCNF:** For every non-trivial functional dependency X -> Y, X is a superkey.\n\n## ACID Properties\n1. **Atomicity:** All-or-nothing execution via undo/redo logs.\n2. **Consistency:** Preserves all integrity constraints.\n3. **Isolation:** Concurrent transactions do not expose uncommitted anomalies.\n4. **Durability:** Committed updates survive system crashes.',
    TRUE, TRUE
  WHERE NOT EXISTS (SELECT 1 FROM public.learning_notes WHERE topic_id = v_t_db);

  INSERT INTO public.learning_notes (topic_id, title, content_markdown, is_published, is_demo_content)
  SELECT v_t_os, '[Demo Note] Deadlock Conditions & Virtual Memory',
    E'## Four Necessary Conditions for Deadlock\n1. **Mutual Exclusion** — At least one resource is held in a non-shareable mode.\n2. **Hold and Wait** — A process holds at least one resource while waiting for additional resources.\n3. **No Preemption** — Resources cannot be forcibly taken away.\n4. **Circular Wait** — A closed chain of processes each waiting for a resource held by the next.\n\n## Paging & Thrashing\n- **Demand paging** loads pages only when referenced (page fault).\n- **Thrashing** occurs when the working set exceeds available physical frames.',
    TRUE, TRUE
  WHERE NOT EXISTS (SELECT 1 FROM public.learning_notes WHERE topic_id = v_t_os);

  -- Sample Book References
  INSERT INTO public.topic_resources (topic_id, resource_type, title, book_author, book_edition, chapter_reference, description, display_order)
  SELECT v_t_db, 'book_reference', 'Database System Concepts', 'Silberschatz, Korth, Sudarshan', '7th Edition', 'Chapters 7 & 17', 'Authoritative reference for relational design, normalization, and transactions.', 1
  WHERE NOT EXISTS (SELECT 1 FROM public.topic_resources WHERE topic_id = v_t_db AND title = 'Database System Concepts');

  INSERT INTO public.topic_resources (topic_id, resource_type, title, book_author, book_edition, chapter_reference, description, display_order)
  SELECT v_t_aa, 'book_reference', 'Introduction to Algorithms (CLRS)', 'Cormen, Leiserson, Rivest, Stein', '4th Edition', 'Chapters 4 & 14', 'Standard reference for recurrences, Master Theorem, and dynamic programming.', 1
  WHERE NOT EXISTS (SELECT 1 FROM public.topic_resources WHERE topic_id = v_t_aa AND title = 'Introduction to Algorithms (CLRS)');

  -- ==========================================================================
  -- 10 VERIFIED DEMO MCQs (1 per Common Core course, clearly marked is_demo_content = TRUE)
  -- Inserted as draft first, options added, then published to satisfy the 4-option/1-correct trigger.
  -- ==========================================================================
  IF NOT EXISTS (SELECT 1 FROM public.questions WHERE is_demo_content = TRUE LIMIT 1) THEN
    -- Q1: Programming Fundamentals
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_pf, v_t_pf, '[Demo] In a language supporting both pass-by-value and pass-by-reference, what happens when a function modifies a parameter passed by value?', 'Pass-by-value copies the argument into the callee stack frame, so mutations inside the function affect only the local copy and leave the caller variable unchanged.', 'Easy', 'Understand', 'Demo Question Bank - PF', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', 'Only the local copy inside the function is modified; the caller variable remains unchanged.', TRUE, 1),
      (v_q, 'B', 'The caller variable is permanently overwritten in memory.', FALSE, 2),
      (v_q, 'C', 'A compile-time error occurs whenever a value parameter is reassigned.', FALSE, 3),
      (v_q, 'D', 'The parameter is automatically moved to the heap.', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;

    -- Q2: OOP
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_oop, v_t_oop, '[Demo] Which OOP mechanism enables a base-class reference to invoke an overridden method implementation defined in a derived class at runtime?', 'Runtime (dynamic) polymorphism resolves overridden virtual methods via dynamic dispatch (e.g., vtable) based on the actual object type rather than the reference type.', 'Easy', 'Understand', 'Demo Question Bank - OOP', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', 'Method overloading', FALSE, 1),
      (v_q, 'B', 'Dynamic polymorphism (late binding)', TRUE, 2),
      (v_q, 'C', 'Constructor chaining', FALSE, 3),
      (v_q, 'D', 'Static encapsulation', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;

    -- Q3: Database Systems
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_db, v_t_db, '[Demo] A relation R(A, B, C) has candidate key A and functional dependencies A -> B and B -> C. Which highest normal form does R satisfy?', 'R has no partial dependencies (single-attribute key A), so it satisfies 2NF. However, A -> B -> C is a transitive dependency of non-prime attribute C on candidate key A, violating 3NF.', 'Medium', 'Analyze', 'Demo Question Bank - DB', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', '1NF only', FALSE, 1),
      (v_q, 'B', '2NF (violates 3NF due to transitive dependency)', TRUE, 2),
      (v_q, 'C', '3NF', FALSE, 3),
      (v_q, 'D', 'BCNF', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;

    -- Q4: Data Structures
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_ds, v_t_ds, '[Demo] What is the worst-case time complexity of inserting an element into a binary min-heap containing n elements?', 'Inserting into a binary heap appends the element at the next leaf position and bubbles it up along the height of the complete binary tree, which is O(log n).', 'Easy', 'Apply', 'Demo Question Bank - DS', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', 'O(1)', FALSE, 1),
      (v_q, 'B', 'O(log n)', TRUE, 2),
      (v_q, 'C', 'O(n)', FALSE, 3),
      (v_q, 'D', 'O(n log n)', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;

    -- Q5: Information Security
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_is, v_t_is, '[Demo] In public-key cryptography, which key does a sender use to create a digital signature that proves message integrity and non-repudiation?', 'A digital signature is generated by encrypting/signing the cryptographic hash of the message with the sender''s private key, allowing anyone with the sender''s public key to verify authenticity.', 'Medium', 'Apply', 'Demo Question Bank - InfoSec', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', 'Sender''s private key', TRUE, 1),
      (v_q, 'B', 'Sender''s public key', FALSE, 2),
      (v_q, 'C', 'Receiver''s private key', FALSE, 3),
      (v_q, 'D', 'A shared symmetric session key', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;

    -- Q6: Artificial Intelligence
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_ai, v_t_ai, '[Demo] For A* tree search to guarantee finding an optimal (lowest-cost) path, what property must the heuristic function h(n) satisfy?', 'An admissible heuristic never overestimates the true minimum cost to reach the goal (h(n) <= h*(n)), which guarantees optimality in A* tree search.', 'Medium', 'Understand', 'Demo Question Bank - AI', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', 'It must always overestimate the remaining cost.', FALSE, 1),
      (v_q, 'B', 'It must be admissible (never overestimate the true cost to the goal).', TRUE, 2),
      (v_q, 'C', 'It must return a constant value greater than the path cost.', FALSE, 3),
      (v_q, 'D', 'It must only be used on unweighted graphs.', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;

    -- Q7: Computer Networks
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_cn, v_t_cn, '[Demo] During TCP congestion control, how does the congestion window (cwnd) grow during the Slow Start phase upon receiving acknowledgments?', 'Despite its name, Slow Start increases cwnd exponentially—by 1 MSS for each ACK received, effectively doubling cwnd every round-trip time (RTT) until ssthresh or packet loss.', 'Medium', 'Analyze', 'Demo Question Bank - CN', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', 'Linearly by 1 MSS per RTT', FALSE, 1),
      (v_q, 'B', 'Exponentially, approximately doubling every RTT', TRUE, 2),
      (v_q, 'C', 'It remains fixed at the receiver advertised window', FALSE, 3),
      (v_q, 'D', 'It halves on every successful ACK', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;

    -- Q8: Software Engineering
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_se, v_t_se, '[Demo] Which testing technique derives test cases strictly from software specifications and input-output behavior without inspecting internal source code?', 'Black-box testing (e.g., equivalence partitioning, boundary value analysis) validates external behavior against requirements without relying on internal code structure.', 'Easy', 'Understand', 'Demo Question Bank - SE', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', 'Branch coverage testing', FALSE, 1),
      (v_q, 'B', 'Black-box testing', TRUE, 2),
      (v_q, 'C', 'Mutation testing', FALSE, 3),
      (v_q, 'D', 'Control-flow path testing', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;

    -- Q9: Operating Systems
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_os, v_t_os, '[Demo] Which page replacement algorithm is known to suffer from Belady''s anomaly, where allocating more physical frames can increase the number of page faults?', 'FIFO (First-In, First-Out) is not a stack algorithm and can exhibit Belady''s anomaly for certain reference strings, whereas LRU and Optimal do not.', 'Medium', 'Analyze', 'Demo Question Bank - OS', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', 'Least Recently Used (LRU)', FALSE, 1),
      (v_q, 'B', 'Optimal (Belady''s MIN)', FALSE, 2),
      (v_q, 'C', 'First-In, First-Out (FIFO)', TRUE, 3),
      (v_q, 'D', 'Working-Set Clock', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;

    -- Q10: Analysis of Algorithms
    INSERT INTO public.questions (course_id, primary_topic_id, statement, explanation, difficulty, cognitive_level, source_reference, review_status, publication_status, is_demo_content)
    VALUES (v_aa, v_t_aa, '[Demo] Using the Master Theorem, what is the asymptotic solution to the recurrence T(n) = 2T(n/2) + n log n?', 'Here a = 2, b = 2, so n^(log_b a) = n. Since f(n) = n log n = Theta(n^(log_b a) * log^1 n), Case 2 of the extended Master Theorem applies, yielding Theta(n log^2 n).', 'Hard', 'Evaluate', 'Demo Question Bank - Algorithms', 'approved', 'unpublished', TRUE)
    RETURNING id INTO v_q;
    INSERT INTO public.question_options (question_id, option_label, option_text, is_correct, display_order) VALUES
      (v_q, 'A', 'Theta(n log n)', FALSE, 1),
      (v_q, 'B', 'Theta(n log^2 n)', TRUE, 2),
      (v_q, 'C', 'Theta(n^2)', FALSE, 3),
      (v_q, 'D', 'Theta(n)', FALSE, 4);
    UPDATE public.questions SET publication_status = 'published' WHERE id = v_q;
  END IF;

  -- ==========================================================================
  -- DEMO MOCK EXAM (PART A + PART B)
  -- ==========================================================================
  INSERT INTO public.exams (title, slug, description, exam_type, duration_minutes, total_marks, passing_percentage, includes_part_b, is_published, is_demo_content)
  VALUES (
    '[Demo] NSCT Full-Length Diagnostic Mock Exam #1',
    'demo-nsct-diagnostic-mock-1',
    'A realistic demonstration mock examination combining Part A Common Computing Core MCQs and a Part B Prompt Writing scenario.',
    'mock_exam', 60, 100, 50, TRUE, TRUE, TRUE
  )
  ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_exam;

  IF NOT EXISTS (SELECT 1 FROM public.exam_sections WHERE exam_id = v_exam) THEN
    INSERT INTO public.exam_sections (exam_id, title, section_type, weight_percentage, question_count, duration_minutes, display_order)
    VALUES (v_exam, 'Part A: Common Computing Core', 'part_a_common', 75, 10, 40, 1)
    RETURNING id INTO v_sec_common;

    INSERT INTO public.exam_sections (exam_id, title, section_type, weight_percentage, question_count, duration_minutes, display_order)
    VALUES (v_exam, 'Part B: Structured Prompt Writing', 'part_b_prompt', 25, 1, 20, 2)
    RETURNING id INTO v_sec_part_b;

    INSERT INTO public.exam_questions (exam_id, exam_section_id, question_id, marks, display_order)
    SELECT v_exam, v_sec_common, q.id, 1.00, ROW_NUMBER() OVER (ORDER BY q.created_at)
    FROM public.questions q
    WHERE q.publication_status = 'published' AND q.is_demo_content = TRUE
    ON CONFLICT (exam_id, question_id) DO NOTHING;
  END IF;

  -- ==========================================================================
  -- DEMO PART B SCENARIOS
  -- ==========================================================================
  INSERT INTO public.scenarios (
    exam_id, title, slug, context_description, requirements_markdown,
    suggested_min_words, suggested_max_words, difficulty, is_published, is_demo_content
  ) VALUES (
    v_exam,
    '[Demo] University Course Registration System Under Peak Load',
    'demo-university-registration-peak-load',
    'A public university with 25,000 undergraduate students experiences severe slowdowns and duplicate seat allocations during the first 30 minutes of semester course registration. The legacy monolith uses a single relational database without proper isolation or queue throttling.',
    E'Write a structured, verifiable technical prompt/specification (300–600 words) that instructs an engineering team or technical assistant to:\n\n1. **Diagnose** the root concurrency, database locking, and architectural bottlenecks.\n2. **Formulate** explicit functional and non-functional requirements (latency, seat-capacity invariants, fairness).\n3. **Design** a revised architecture covering transaction isolation, indexing, caching, and graceful degradation.\n4. **Identify** trade-offs, security risks (e.g., automated scraping/bots), and limitations of the proposed approach.\n5. **Define** concrete acceptance tests and measurable verification criteria.',
    300, 600, 'Medium', TRUE, TRUE
  )
  ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_scen1;

  INSERT INTO public.scenarios (
    title, slug, context_description, requirements_markdown,
    suggested_min_words, suggested_max_words, difficulty, is_published, is_demo_content
  ) VALUES (
    '[Demo] Secure Healthcare Appointment & Audit Trail Design',
    'demo-healthcare-appointment-audit-trail',
    'A network of 15 district clinics wants to digitize patient appointment scheduling and basic clinical notes while maintaining strict patient privacy, offline tolerance during network outages, and tamper-evident audit trails.',
    E'Draft a comprehensive, verifiable problem-solving prompt (300–600 words) addressing:\n\n1. **Abstraction & Core Concepts:** Data model boundaries between public scheduling and sensitive clinical records.\n2. **Problem Formulation:** Stakeholders, privacy constraints, intermittent connectivity, and auditability goals.\n3. **System Design & Evaluation:** Authentication, role-based access control, encryption at rest/in transit, and sync conflict resolution.\n4. **Tools, Techniques & Limitations:** Practical trade-offs for low-bandwidth clinics and operational risks.\n5. **Verifiability:** Explicit output checklist and security verification tests.',
    300, 600, 'Hard', TRUE, TRUE
  )
  ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title RETURNING id INTO v_scen2;
END;
$$;

-- 8. PLATFORM SETTINGS
INSERT INTO public.platform_settings (setting_key, setting_value, description) VALUES
  ('platform_identity', '{"name": "SkillRaah", "tagline": "Your Path to Skills and Success.", "alt_tagline": "Learn. Practice. Prove Your Skills.", "is_free": true, "strictly_non_ai": true, "modules": ["NSCT Preparation"], "disclaimer": "SkillRaah is an independent, 100% free learning and competency preparation platform and is not affiliated with or endorsed by HEC Pakistan."}'::jsonb, 'Core platform identity and legal disclaimer'),
  ('part_b_defaults', '{"min_words": 300, "max_words": 600, "manual_review_only": true}'::jsonb, 'Part B writing guidelines and non-AI manual review policy')
ON CONFLICT (setting_key) DO NOTHING;
