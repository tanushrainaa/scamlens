import fs from 'node:fs';
const edit=(p,f)=>fs.writeFileSync(p,f(fs.readFileSync(p,'utf8')));
edit('src/storage/historyStore.ts',s=>s.replace("  if (typeof parsed !== 'object' || parsed === null || parsed.version", "  const imported = parsed as Record<string, unknown> | null;\n  if (typeof imported !== 'object' || imported === null || imported.version").replaceAll('Array.isArray(parsed.scans)','Array.isArray(imported.scans)').replaceAll('parsed.scans.length','imported.scans.length').replaceAll('parsed.scans.some','imported.scans.some'));
edit('src/engine/scoring.ts',s=>{
 const a=s.indexOf('  for (const finding of dedupeByRule(findings))'),b=s.indexOf('\n  return scores;',a);
 return s.slice(0,a)+`  const unique = dedupeByRule(findings);
  const boosts = [...new Map(combos.map(c => [c.id, c])).values()];
  for (const category of CATEGORIES) {
    const weights = unique.filter(f => !f.mitigated && f.category === category).map(f => f.weight);
    weights.push(...boosts.filter(c => c.categories.includes(category)).map(c => c.weight));
    scores[category] = Math.round(noisyOr(weights) * 100);
  }`+s.slice(b);
});
