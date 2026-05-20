export type QuestionType = 'MCQ' | 'Descriptive';
export type BloomLevel = 'Remember' | 'Understand' | 'Apply' | 'Analyze' | 'Evaluate' | 'Create';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface QuestionGenerationPayload {
  subject: string;
  topic: string;
  syllabus?: string;
  type: QuestionType;
  marks?: number;
  bloom: BloomLevel;
  difficulty: Difficulty;
  answersRequired: boolean;
  count: number;
  tags?: string[];
}

export interface QuestionDraftInput {
  subject: string;
  topic: string;
  syllabus?: string;
  type: QuestionType;
  marks?: number;
  bloom: BloomLevel;
  difficulty: Difficulty;
  answersRequired: boolean;
  options?: string[];
  answer?: string;
  tags?: string[];
  questionText: string;
}

export interface PaperSectionPayload {
  header: string;
  answerAny: number;
  totalQuestions: number;
  marksPerQuestion: number;
  criteria?: {
    subject?: string;
    topic?: string;
    type?: QuestionType;
    difficulty?: Difficulty;
    bloom?: BloomLevel;
    tags?: string[];
  };
}

export interface PaperTemplatePayload {
  title: string;
  description?: string;
  sections: PaperSectionPayload[];
}
