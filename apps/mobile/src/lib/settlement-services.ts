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

export interface CuratedFaq {
  key: string;
  taskKeys: string[];
  question: string;
  answer: string;
  sourceUrl: string;
  verifiedOn: string;
}

export const settlementAgencies: SettlementAgency[] = [
  {
    key: "mosac",
    name: "MOSAIC",
    topics: ["employment", "housing", "language", "settlement"],
    location: "Lower Mainland",
    languages: ["English", "French", "Many community languages"],
    eligibility: "Immigrants and refugees in Metro Vancouver",
    phone: "604-255-4900",
    url: "https://www.mosaicbc.org/",
    availabilityNote: "Check the current program schedule before travelling.",
  },
  {
    key: "issbc",
    name: "ISSofBC",
    topics: ["employment", "credentials", "language", "benefits"],
    location: "British Columbia",
    languages: ["English", "Multiple community languages"],
    eligibility: "Eligible newcomers; program-specific criteria apply",
    phone: "604-684-2561",
    url: "https://issbc.org/",
    availabilityNote: "Appointments and wait times vary by program.",
  },
];

export const curatedFaqs: CuratedFaq[] = [
  {
    key: "msp_wait",
    taskKeys: ["health_coverage_msp", "private_health_insurance"],
    question: "How long will I wait for MSP coverage?",
    answer:
      "Coverage generally begins after the rest of the arrival month and two full calendar months. Keep interim private insurance active until MSP begins.",
    sourceUrl:
      "https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/eligibility-and-enrolment/how-to-enrol",
    verifiedOn: "2026-12-10",
  },
  {
    key: "sin_start",
    taskKeys: ["national_tax_id"],
    question: "Can I work before my SIN arrives?",
    answer:
      "Review the permit conditions and official Service Canada guidance before starting work; do not rely on an application confirmation as a SIN.",
    sourceUrl:
      "https://www.canada.ca/en/employment-social-development/services/sin.html",
    verifiedOn: "2026-12-10",
  },
];
