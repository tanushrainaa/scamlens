/**
 * Mitigations: reasons to *lower* the risk.
 *
 * ScamLens is a risk estimator, so it must be able to say "this looks like a
 * warning, not a request". These are the contexts in which a suspicious phrase
 * is explained away, and every one of them is shown to the user — a mitigation
 * that is applied silently would be an unexplained verdict, which this product
 * promises never to produce.
 */

import type { Finding, Mitigation, UrlAnalysis } from './types';

/** Phrases that turn a credential keyword into a warning rather than a request. */
const NEGATION_PATTERNS: readonly RegExp[] = [
  /\bdo not share\b/,
  /\bdon't share\b/,
  /\bnever share\b/,
  /\bnot share\b/,
  /\bdo not disclose\b/,
  /\bnever disclose\b/,
  /\bdo not give\b/,
  /\bdon't give\b/,
  /\bnever give\b/,
  /\bdo not tell\b/,
  /\bdon't tell\b/,
  /\bnever ask\b/,
  /\bwill never ask\b/,
  /\bbank will never\b/,
  /\bno one (?:will |can )?ask\b/,
  /\bnobody (?:will |can )?ask\b/,
  /\bdo not send\b/,
  /\bdon't send\b/,
  /\bnever send\b/,
  /\bwithout asking\b/,
  /\bnever (?:provide|submit|enter|type|read out|forward)\b/,
  /\bplease do not\b/,
  // The user already took the protective action, so the request was not complied with.
  /\bdeclined\b/,
  /\brejected\b/,
  /\bdenied\b/,
  /\byou (?:did not|didn't) accept\b/,
  /\bnot accepted\b/,
  /\b(?:mat batao|kisi ko mat|mat karo|bato mat|mat share karo)\b/,
];

// Limit the clause lookup and the adjacent code announcement check.
const WARNING_SOURCE = NEGATION_PATTERNS.map((pattern) => pattern.source).join('|');
const WARNING_RE = new RegExp(WARNING_SOURCE, 'i');
const ALL_WARNINGS_RE = new RegExp(WARNING_SOURCE, 'gi');
const NEGATION_WINDOW = 120;

const MONEY_RE =
  /\b(?:rs\.?|₹|rupees|paisa|paise|paisa|money|cash|amount|fee|charge|charges|prize|reward|cashback|deposit|payment|payout|salary|income|kamai)\b/;

const ASK_RE =
  /\b(?:click|tap|open|install|download|share|send|provide|submit|enter|type|read out|forward|approve|accept|pay|call|contact|verify|update|complete|download karo|karo|karoge|dena|dikhao|batao|mangta)\b/;

const MASKED_ACCOUNT_RE = /(?:a\/?c|account)\s*(?:no\.?\s*)?(?:[*xX]{2,}\s*\d{2,}|\d{4}\s*\*{2,}|\*{4}\d{4})/;

const AMOUNT_RE = /(?:debited|credited|paid|paid to|rs\.?|₹|rupees)\s*(?:rs\.?|₹)?\s*\d+/;

export interface MitigationInput {
  original: string;
  /** Lowercased, deobfuscated layer used for context searches. */
  normalized: string;
  findings: Finding[];
  urls: UrlAnalysis[];
}

export interface MitigationResult {
  findings: Finding[];
  mitigations: Mitigation[];
  /** Total fraction of risk removed, 0..0.9. */
  reduction: number;
}

/** Remove safety warnings so they cannot be mistaken for a request. */
function stripNegations(text: string): string {
  return text.replace(ALL_WARNINGS_RE, ' ');
}

/** Exclude a rule only when every match belongs to a warning or code announcement. */
function hasNegationNear(original: string, matches: { start: number; end: number }[]): boolean {
  if (matches.length === 0) return false;

  return matches.every(({ start, end }) => {
    const before = original.slice(Math.max(0, start - NEGATION_WINDOW), start).toLowerCase();
    const evidence = original.slice(start, end).toLowerCase();
    const prefix = before.split(/[.!?;\n]|\b(?:but|however|instead|then|now)\b/).pop() ?? '';
    if (ASK_RE.test(stripNegations(prefix + evidence))) return false;
    if (WARNING_RE.test(prefix + evidence)) return true;

    // An informational code announcement can precede its explicit safety warning.
    const following = original.slice(end, end + NEGATION_WINDOW).toLowerCase();
    const [ending, nextSentence = ''] = following.split(/[.!?;\n]/, 2);
    const announcement = /\botp\s*(?:(?:for [a-z ]{1,40} )?is\s*)?[:#]?\s*\d{4,8}\b/.test(prefix + evidence + ending);
    return announcement && /^(?:bank will never ask|do not share|never share|don't share)\b/.test(nextSentence.trim());
  });
}

/**
 * Apply every applicable mitigation and return the adjusted findings.
 */
export function applyMitigations(input: MitigationInput): MitigationResult {
  const { original, normalized, findings, urls } = input;
  const mitigations: Mitigation[] = [];
  const adjusted: Finding[] = [];
  let reduction = 0;

  // --- 1. Safety-warning context --------------------------------------
  const safetyFindings: Finding[] = [];
  for (const finding of findings) {
    if (!['credential_theft', 'impersonation', 'payment_redflag', 'regional'].includes(finding.category)) {
      adjusted.push(finding);
      continue;
    }
    if (finding.mitigated) {
      adjusted.push(finding);
      continue;
    }
    if (hasNegationNear(original, finding.matches)) {
      safetyFindings.push(finding);
    } else {
      adjusted.push(finding);
    }
  }

  for (const finding of safetyFindings) {
    adjusted.push({
      ...finding,
      mitigated: true,
      mitigationReason: 'The matched evidence forms part of a credential warning or a code announcement with an explicit warning.',
    });
    mitigations.push({
      id: `safety_warning_${finding.ruleId}`,
      category: finding.category,
      title: `Safety warning downgrades "${finding.label}"`,
      explanation:
        'The matched rule weight was excluded in this context. A warning does not establish who sent the message.',
      reduction: 0,
    });
  }

  // --- 2. No money, no action, no link ---------------------------------
  const clean = stripNegations(normalized);
  const asksForMoney = MONEY_RE.test(clean);
  const asksForAction = ASK_RE.test(clean) || adjusted.some((finding) =>
    finding.ruleId === 'hindi_code_request' && !finding.mitigated);

  if (urls.length === 0 && !asksForMoney && !asksForAction) {
    reduction += 0.1;
    mitigations.push({
      id: 'no_money_or_action',
      title: 'No money, no action and no link requested',
      explanation:
        'Nothing in this message asks you to move money, click a link or hand over a credential. The phrases flagged are contextual rather than a request.',
      reduction: 0.1,
    });
  }

  // --- 3. Informational transaction alert ------------------------------
  const isTransactionAlert =
    urls.length === 0 && MASKED_ACCOUNT_RE.test(clean) && AMOUNT_RE.test(clean) && !asksForAction;

  if (isTransactionAlert) {
    reduction += 0.15;
    mitigations.push({
      id: 'transaction_alert',
      title: 'Looks like an informational transaction alert',
      explanation:
        'The message has the shape of a bank debit/credit notification — a masked account reference, an amount and a transaction — with no link and no request. Real banks format alerts this way so that the last four digits alone are not usable.',
      reduction: 0.15,
    });
  }

  reduction = Math.min(0.9, reduction);

  return { findings: adjusted, mitigations, reduction };
}
