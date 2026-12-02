export type SatisfactionScore = 1 | 2 | 3;

export interface FaqItem {
  id: number;
  category: string;
  question: string;
  answer: string;
  keywords: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  interactionId?: number;
  faqId?: number;
  status?: 'exact' | 'ambiguous' | 'not_found';
  isClosestMatch?: boolean;
  needsEscalation?: boolean;
  suggestedFaqs?: FaqItem[];
  rating?: SatisfactionScore;
  error?: boolean;
}

export interface SupportTicket {
  id: number;
  ticket_code: string;
  full_name: string;
  company: string | null;
  phone: string;
  email: string;
  question: string;
  source: string;
  created_at: string;
}

export interface EvaluationMetrics {
  faqCount: number;
  chatCount: number;
  ticketCount: number;
  ratingsBreakdown: {
    sad: number;
    neutral: number;
    happy: number;
  };
  recentTickets: SupportTicket[];
}
