export interface PackDocument {
  key: string;
  title: string;
  type: "have" | "need";
  description: string;
}

export interface PackStep {
  key: string;
  title: string;
  description: string;
  dayOffset: number;
}

export interface PackItem {
  key: string;
  module: string;
  title: { en: string; fr?: string };
  anchor: string;
  due_offset_days: number;
  deadline_type: "hard" | "recommended" | "whenever";
  priority: "high" | "medium" | "low";
  eligibility: { statuses: string[]; permit_types: string[] };
  steps: { en: string; fr?: string }[];
  documents: string[];
  cost: {
    amount: number;
    currency: string;
    note?: string;
    minimum?: number;
    maximum?: number;
    mandatory?: boolean;
    optional?: boolean;
  };
  where: { type: string; official_url: string };
  what_to_say: { en: string; fr?: string };
  source_url: string;
  verified_on: string;
  prerequisites?: string[];
  why_relevant?: { en: string; fr?: string };
  appointment?: {
    durationMinutes?: number;
    requiredDocuments?: string[];
    reminderMinutes?: number[];
  };
  family_relevance?: {
    spouse?: boolean;
    children?: boolean;
    tags?: string[];
  };
}

export interface Pack {
  id: string;
  country: string;
  region: string;
  items: PackItem[];
}
