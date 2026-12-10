export interface TimelineItem {
  key: string;
  title: string;
  description: string;
  category: string;
  dayOffset: number;
}

export interface Profile {
  country: string;
  region: string;
  arrivalDate: string;
}

export interface CostRange {
  amount: number;
  currency: string;
  note?: string;
  minimum?: number;
  maximum?: number;
  mandatory?: boolean;
  optional?: boolean;
}

export interface FamilyRelevance {
  spouse?: boolean;
  children?: boolean;
  tags?: string[];
}

export interface AppointmentTemplate {
  durationMinutes?: number;
  requiredDocuments?: string[];
  reminderMinutes?: number[];
}

export interface OfficialSource {
  title: string;
  url: string;
  verifiedOn: string;
}

export interface FaqEntry {
  key: string;
  taskKeys: string[];
  question: { en: string; fr?: string };
  answer: { en: string; fr?: string };
  source: OfficialSource;
}

export interface SettlementAgency {
  key: string;
  name: string;
  topics: string[];
  location: string;
  languages: string[];
  eligibility?: string;
  phone?: string;
  url: string;
  availabilityNote?: string;
}
