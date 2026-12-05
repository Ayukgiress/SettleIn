import { caBcPack } from '@settlein/country-packs';
import type { UserProfile } from '../store/profile.store';
import type { TimelineEntry } from '../store/timeline.store';

/**
 * Set to false when a real backend is available. In demo mode the API client
 * returns local data and the navigation guard skips auth/onboarding so every
 * screen can be reviewed offline.
 */
export const DEMO_MODE = false;

export const demoProfile: UserProfile = {
  id: 'demo-user-1',
  email: 'demo@settlein.ca',
  name: 'Alex Demo',
  country: 'CA',
  region: 'lower-mainland',
  arrivalDate: new Date().toISOString().slice(0, 10),
  status: 'just_arrived',
  permitType: 'work_permit',
  language: 'en',
};

export const demoTimeline: TimelineEntry[] = caBcPack.items.map((item) => ({
  key: item.key,
  title: item.title.en,
  titleFr: item.title.fr,
  description: item.steps?.[0]?.en ?? '',
  category: item.module,
  priority: (item.priority ?? 'medium') as 'high' | 'medium' | 'low',
  status: 'pending',
  dueDate: new Date(Date.now() + item.due_offset_days * 86400000).toISOString(),
  dayOffset: item.due_offset_days,
}));

export interface DemoChatResponse {
  answer: string;
  sources: string[];
  fallback: boolean;
}

export function demoChatResponse(message: string): DemoChatResponse {
  const m = message.toLowerCase();
  if (m.includes('sin') || m.includes('social insurance')) {
    return {
      answer:
        'Apply for your SIN online at Service Canada or in person at a Service Canada Centre. You need one primary ID (PR card, COPR, or permit) and one secondary ID (valid passport or Canadian government ID).',
      sources: [
        'https://www.canada.ca/en/employment-social-development/services/sin/required-documents.html',
      ],
      fallback: false,
    };
  }
  return {
    answer:
      "I can only answer from verified government sources. I don't have verified information about that.",
    sources: ['https://www.canada.ca/'],
    fallback: true,
  };
}

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

export async function demoApiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  await delay();

  if (path === '/auth/login' || path === '/auth/register') {
    return {
      token: 'demo-token',
      refreshToken: 'demo-refresh',
      user: demoProfile,
    } as T;
  }
  if (path === '/auth/logout') return undefined as T;
  if (path.startsWith('/packs/')) return caBcPack as T;
  if (path === '/me/profile') return demoProfile as T;
  if (path === '/me/timeline') {
    return { items: demoTimeline, arrivalDate: demoProfile.arrivalDate } as T;
  }
  if (path === '/me/push-token') return undefined as T;

  if (path === '/me/sync') return undefined as T;
  if (path === '/analytics/events') return { ok: true } as T;
  if (path === '/chat/ask') {
    let message = '';
    try {
      message = (JSON.parse((options.body as string) ?? '{}') as { message?: string }).message ?? '';
    } catch {
      // ignore
    }
    return demoChatResponse(message) as T;
  }

  if (path.startsWith('/community/questions') && (!options.method || options.method === 'GET')) {
    return {
      questions: [
        {
          id: 'q1',
          title: 'How long does it take to get a SIN number?',
          body: 'I applied online last week and haven\'t heard back.',
          tags: ['documents'],
          authorName: 'Maria S.',
          createdAt: new Date().toISOString(),
          answers: [
            {
              id: 'a1',
              body: 'Online applications typically take 5–10 business days. You can also visit a Service Canada Centre in person for same-day service.',
              authorName: 'Settlement Worker – MOSAIC',
              isVerified: true,
              upvotes: 14,
              downvotes: 0,
              userVote: null,
              createdAt: new Date().toISOString(),
            },
          ],
        },
        {
          id: 'q2',
          title: 'Can I open a bank account without a permanent address?',
          body: '',
          tags: ['banking'],
          authorName: 'Ahmed K.',
          createdAt: new Date().toISOString(),
          answers: [
            {
              id: 'a2',
              body: 'Yes — most major banks accept a letter from a shelter, hostel, or settlement agency as proof of address. Bring your passport and immigration documents.',
              authorName: 'Community Member',
              isVerified: false,
              upvotes: 7,
              downvotes: 1,
              userVote: null,
              createdAt: new Date().toISOString(),
            },
          ],
        },
      ],
      total: 2,
    } as T;
  }

  if (path === '/community/questions' && options.method === 'POST') {
    let body: { title?: string; body?: string; tags?: string[] } = {};
    try { body = JSON.parse(options.body as string); } catch { /* ignore */ }
    return {
      id: `q-${Date.now()}`,
      title: body.title ?? '',
      body: body.body ?? '',
      tags: body.tags ?? [],
      authorName: 'You',
      answers: [],
      createdAt: new Date().toISOString(),
    } as T;
  }

  if (path.includes('/vote')) {
    return { upvotes: 1, downvotes: 0, userVote: 1 } as T;
  }

  throw new Error(`Demo: no mock for ${path}`);
}
