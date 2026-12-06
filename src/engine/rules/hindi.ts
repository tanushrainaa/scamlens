import type { Rule } from '../types';

export const hindiRules: Rule[] = [
  {
    id: 'hindi_code_request',
    category: 'credential_theft',
    label: 'Requests an authentication code in Hindi',
    weight: 0.65,
    patterns: [/(?:ओटीपी|सत्यापन कोड)\s+(?:भेजें|भेजो|बताएँ|बताओ)/gu],
    explanation: 'The text asks the recipient to send or disclose an authentication code.',
    legitimateBehavior: 'A code notification normally warns you to keep the code private.',
    advice: 'Keep the code private and independently verify the request.',
  },
];
