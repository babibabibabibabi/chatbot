export type RegisterType = 'ty' | 'vy';

export type GeminiKeyStatus = 'none' | 'configured' | 'verified';

export interface SituationCategory {
  id: string;
  label: string;
  russianLabel: string;
  defaultRegister: RegisterType;
  culturalHint: string;
  quickPrompts: {
    label: string;
    text: string;
  }[];
}

export interface ConversationTurn {
  role: 'learner' | 'interlocutor';
  russian: string;
  korean?: string;
}

export interface CoachResult {
  colloquialExpression: string;
  koreanMeaning: string;
  draftFeedback: string;
  pronunciationKr: string;
  stressedExpression: string;
  culturalTip: string;
  interlocutorReply: string;
  interlocutorReplyStressed: string;
  interlocutorReplyKr: string;
  lessonSummary: string;
  isUncertainFallback: boolean;
}

export interface ConversationEntry {
  id: string;
  userInput: string;
  situationId: string;
  situationLabel: string;
  register: RegisterType;
  result: CoachResult;
  createdAt: string;
}

export interface CurriculumItem {
  id: string;
  title: string;
  situationLabel: string;
  register: RegisterType;
  culturalFocus: string;
  starterPrompt: string;
  sampleKorean: string;
}

export interface SavedCard {
  id: string;
  situationId: string;
  situationLabel: string;
  register: RegisterType;
  userInput: string;
  colloquialExpression: string;
  koreanMeaning: string;
  stressedExpression: string;
  pronunciationKr: string;
  culturalTip: string;
  interlocutorReply: string;
  interlocutorReplyStressed: string;
  interlocutorReplyKr: string;
  lessonSummary: string;
  createdAt: string;
}
