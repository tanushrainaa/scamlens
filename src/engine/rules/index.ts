/**
 * Rule registry.
 *
 * Adding a rule: drop a new file under rules/ exporting an array of `Rule`,
 * import it here, and push it onto `RULES`. Nothing else in the engine needs to
 * change — tests for the new rule belong in tests/engine.test.ts.
 *
 * To add a region, create rules/regionalXyz.ts exporting `regionalXyzRules` and
 * include it alongside regionalIndiaRules below.
 */

import { severityFor } from '../intelligence';
import type { Rule } from '../types';
import { credentialRules } from './credentials';
import { urgencyRules } from './urgency';
import { financialLureRules } from './financialLure';
import { impersonationRules } from './impersonation';
import { paymentRules } from './payment';
import { contactRules } from './contact';
import { languageRules } from './language';
import { hindiRules } from './hindi';
import { regionalIndiaRules } from './regionalIndia';

export const RULES: readonly Rule[] = [
  ...credentialRules,
  ...urgencyRules,
  ...financialLureRules,
  ...impersonationRules,
  ...paymentRules,
  ...contactRules,
  ...languageRules,
  ...regionalIndiaRules,
  ...hindiRules,
];

export {
  credentialRules,
  urgencyRules,
  financialLureRules,
  impersonationRules,
  paymentRules,
  contactRules,
  languageRules,
  regionalIndiaRules,
};

/** Total number of static rules, exposed for the About page. */
export const RULE_COUNT = RULES.length;

/** Every rule id, used by the engine self-check in tests. */
export const RULE_IDS: readonly string[] = RULES.map((r) => r.id);


// Metadata is derived from the actual registry so weights and coverage stay in sync.
export const RULE_CATALOG = RULES.map((rule) => ({
  id: rule.id, category: rule.category, purpose: rule.label, weight: rule.weight, severity: severityFor(rule.weight),
  source: 'text' as const,
  languages: rule.id === 'hindi_code_request' ? ['Hindi'] : rule.category === 'regional' ? ['English', 'Hinglish'] : ['English-led'],
  limitation: 'Pattern matching requires context and does not identify the sender.',
}));
