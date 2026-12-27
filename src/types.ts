export type ScenarioCategory = 'email' | 'website' | 'password';

export interface EmailContent {
  sender: string;
  subject: string;
  body: string;
  link_text: string;
  actual_url: string;
}

export interface WebsiteContent {
  url: string;
  has_https: boolean;
  page_title: string;
  description: string;
}

export interface PasswordContent {
  sample_password: string;
  context: string;
}

export interface EmailScenario {
  id: number;
  category: 'email';
  title: string;
  is_safe: boolean;
  content: EmailContent;
  clue: string;
  explanation: string;
}

export interface WebsiteScenario {
  id: number;
  category: 'website';
  title: string;
  is_safe: boolean;
  content: WebsiteContent;
  clue: string;
  explanation: string;
}

export interface PasswordScenario {
  id: number;
  category: 'password';
  title: string;
  is_safe: boolean;
  content: PasswordContent;
  clue: string;
  explanation: string;
}

export type Scenario = EmailScenario | WebsiteScenario | PasswordScenario;

export const CATEGORY_LABELS: Record<ScenarioCategory, string> = {
  email: 'Oltalama E-posta',
  website: 'Web Sitesi Analizi',
  password: 'Parola Güvenliği',
};
