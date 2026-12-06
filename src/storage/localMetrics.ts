import { CATEGORIES, CATEGORY_LABEL, type AnalysisResult } from '../engine/types';
import { VERDICT_ORDER, VERDICT_STYLE } from '../theme';

export function localMetrics(scans: readonly AnalysisResult[]) {
  return {
    high: scans.filter((scan) => scan.verdict === 'critical' || scan.verdict === 'high').length,
    links: scans.filter((scan) => scan.urls.length > 0).length,
    risk: VERDICT_ORDER.map((verdict) => ({ label: VERDICT_STYLE[verdict].label, count: scans.filter((scan) => scan.verdict === verdict).length })),
    categories: CATEGORIES.map((category) => ({
      label: CATEGORY_LABEL[category], count: scans.filter((scan) => scan.findings.some((finding) => finding.category === category && !finding.mitigated)).length,
    })).sort((a, b) => b.count - a.count),
  };
}
