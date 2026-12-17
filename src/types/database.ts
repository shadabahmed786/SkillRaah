export type AppRole =
  | 'super_admin'
  | 'admin'
  | 'content_manager'
  | 'question_reviewer'
  | 'part_b_evaluator'
  | 'reviewer'
  | 'student';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type CognitiveLevel = 'Understand' | 'Apply' | 'Analyze' | 'Evaluate';
export type ReviewStatus = 'draft' | 'in_review' | 'approved' | 'rejected';
export type PublicationStatus = 'unpublished' | 'published' | 'archived';
export type CourseCategory = 'common_core' | 'domain_core';
export type ResourceType = 'pdf' | 'book_reference' | 'external_link' | 'lecture_note';
export type AttemptStatus = 'in_progress' | 'submitted' | 'expired';
export type AttemptMode = 'mock_exam' | 'practice_test';
export type PromptStatus = 'draft' | 'submitted' | 'under_review' | 'evaluated';

export type RubricCriterionKey =
  | 'knowledge_application'
  | 'problem_identification'
  | 'design_evaluation'
  | 'tools_techniques_limitations'
  | 'prompt_craft_verifiability';

export interface RubricCriterionDefinition {
  key: RubricCriterionKey;
  title: string;
  weight: number;
  description: string;
}

export const OFFICIAL_PART_B_RUBRIC: RubricCriterionDefinition[] = [
  {
    key: 'knowledge_application',
    title: 'Knowledge Application and Abstraction',
    weight: 20,
    description:
      'Applies core computing concepts accurately and abstracts domain details cleanly into structured specifications.',
  },
  {
    key: 'problem_identification',
    title: 'Problem Identification and Formulation',
    weight: 25,
    description:
      'Clearly defines the core problem, stakeholders, constraints, assumptions, inputs, and measurable objectives.',
  },
  {
    key: 'design_evaluation',
    title: 'Design and Evaluation',
    weight: 25,
    description:
      'Proposes a sound, cohesive technical design with trade-off analysis, edge-case handling, and evaluation criteria.',
  },
  {
    key: 'tools_techniques_limitations',
    title: 'Tools, Techniques and Limitations',
    weight: 20,
    description:
      'Selects appropriate computing techniques and tools while explicitly identifying risks, bottlenecks, and limitations.',
  },
  {
    key: 'prompt_craft_verifiability',
    title: 'Prompt Craft and Verifiability',
    weight: 10,
    description:
      'Writes clear, unambiguous, structured instructions with concrete acceptance tests and verifiable output formats.',
  },
];

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentProfile {
  id: string;
  user_id: string;
  university_id: string | null;
  university_name: string | null;
  programme_id: string | null;
  semester: number | null;
  graduation_year: number | null;
  study_streak_days: number;
  last_study_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface Programme {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  part_a_common_weight: number;
  part_a_domain_weight: number;
  display_order: number;
  is_active: boolean;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  slug: string;
  category: CourseCategory;
  description: string | null;
  weight_percentage: number;
  display_order: number;
  is_active: boolean;
}

export interface Topic {
  id: string;
  course_id: string;
  parent_topic_id: string | null;
  title: string;
  slug: string;
  summary: string | null;
  display_order: number;
  estimated_minutes: number;
  is_demo_content: boolean;
}

export interface QuestionOption {
  id: string;
  question_id: string;
  option_label: 'A' | 'B' | 'C' | 'D';
  option_text: string;
  is_correct?: boolean;
  display_order: number;
}

export interface Question {
  id: string;
  course_id: string;
  primary_topic_id: string | null;
  statement: string;
  explanation?: string;
  difficulty: Difficulty;
  cognitive_level: CognitiveLevel;
  source_reference: string | null;
  review_status: ReviewStatus;
  publication_status: PublicationStatus;
  is_demo_content: boolean;
  created_at: string;
  updated_at: string;
  options?: QuestionOption[];
  course?: Pick<Course, 'id' | 'code' | 'title' | 'slug'>;
  topic?: Pick<Topic, 'id' | 'title' | 'slug'> | null;
}

export interface Exam {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  exam_type: AttemptMode;
  programme_id: string | null;
  duration_minutes: number;
  total_marks: number;
  passing_percentage: number;
  randomize_questions: boolean;
  randomize_options: boolean;
  includes_part_b: boolean;
  is_published: boolean;
  is_demo_content: boolean;
  created_at: string;
}

export interface ExamAttempt {
  id: string;
  exam_id: string | null;
  user_id: string;
  attempt_mode: AttemptMode;
  title: string;
  status: AttemptStatus;
  started_at: string;
  submitted_at: string | null;
  duration_seconds: number;
  time_limit_seconds: number | null;
  total_questions: number;
  correct_answers: number;
  incorrect_answers: number;
  unanswered_count: number;
  score_percentage: number;
  created_at: string;
}

export interface Scenario {
  id: string;
  programme_id: string | null;
  exam_id: string | null;
  title: string;
  slug: string;
  context_description: string;
  requirements_markdown: string;
  suggested_min_words: number;
  suggested_max_words: number;
  difficulty: Difficulty;
  is_published: boolean;
  is_demo_content: boolean;
  created_at: string;
}

export interface PromptAttempt {
  id: string;
  scenario_id: string;
  exam_attempt_id: string | null;
  user_id: string;
  response_text: string;
  word_count: number;
  status: PromptStatus;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PromptEvaluation {
  id: string;
  prompt_attempt_id: string;
  reviewer_id: string;
  total_score: number;
  overall_feedback: string;
  evaluated_at: string;
}

export interface CriterionScore {
  id: string;
  evaluation_id: string;
  criterion_key: RubricCriterionKey;
  criterion_title: string;
  max_score: number;
  score_awarded: number;
  feedback: string;
}
