import type { RefObject } from 'react';
import type { AnalysisResult } from '../../engine/types';
import { ENGINE_VERSION } from '../../engine/analyze';
import { CATEGORIES } from '../../engine/types';
import type { Category } from '../../engine/types';
import { ResultSection } from './ResultSection';
import { ScoreGauge } from './ScoreGauge';
import { HighlightedText } from './HighlightedText';
import { HighlightLegend } from './HighlightLegend';
import { EvidenceExplorer } from './EvidenceExplorer';
import { assessmentFor } from '../../engine/intelligence';
import { usePreferences } from '../../hooks/useTheme';
import { ContextGuidance } from './ContextGuidance';
import { ComboAlerts } from './ComboAlerts';
import { UrlTable } from './UrlTable';
import { ShowTheMath } from './ShowTheMath';
import { ActionChecklist } from './ActionChecklist';
import { TricksUsed } from './TricksUsed';
import { CategoryBar } from './CategoryBar';
import { SaveButtons } from './SaveButtons';

interface ResultsPanelProps {
  result: AnalysisResult;
  panel: RefObject<HTMLDivElement>;
  onSaved: (id: string) => void;
}

export function ResultsPanel({ result, panel, onSaved }: ResultsPanelProps): JSX.Element {
  const { details } = usePreferences();
  const assessment = assessmentFor(result);
  const categoryScores = result.categoryScores as Readonly<Record<Category, number>>;
  const allCategories = CATEGORIES as readonly Category[];

  return (
    <div
      ref={panel}
      className="result-studio"
    >
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Investigation Studio</h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {result.inputType === 'url' ? 'URL input' : 'Message'}
        </span>
        <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
          Engine v{result.engineVersion || ENGINE_VERSION} · {allCategories.length} categories considered
        </span>
      </header>

      <div className="space-y-8">
        <ResultSection
          id="result-score"
          title="Risk score"
          description="A 0–100 estimate of how closely this message matches known fraud patterns."
        >
          <p className="text-base font-semibold">{assessment.verdict}</p>
          {!result.insufficientInput && <ScoreGauge score={result.score} verdict={result.verdict} />}
          <p className="studio-note">{assessment.active} active signals · {assessment.categories} categories · {assessment.mitigated} mitigated</p>
          <ul className="studio-note list-inside list-disc">{assessment.unknowns.map((item) => <li key={item}>{item}</li>)}</ul>
          <p className="studio-note"><strong>Next step:</strong> {result.actions[0]}</p>
        </ResultSection>

        <ResultSection
          id="result-highlights"
          title="Where the signals are"
          description="Each highlighted phrase is the exact evidence behind a warning."
        >
          <HighlightedText text={result.inputText} highlights={result.highlights} />
          <HighlightLegend highlights={result.highlights} />
        </ResultSection>

        <ResultSection
          id="result-explanations"
          title="Every warning, explained"
          description="Filter evidence and use its title to inspect the source."
        >
          <EvidenceExplorer result={result} />
        </ResultSection>

        <ResultSection
          id="result-combos"
          title="Combinations that raised the score"
          description="Signals that are harmless alone but telling together."
        >
          <ComboAlerts combos={result.combos} />
        </ResultSection>

        <ResultSection
          id="result-urls"
          title="Links found"
          description="Structural checks only — ScamLens never visits these addresses."
        >
          <UrlTable urls={result.urls} />
        </ResultSection>

        <details open={details || undefined} className="technical-details">
          <summary>Technical details and scoring</summary>
        <ResultSection
          id="result-math"
          title="Show the math"
          description="Every term that fed into the score above."
        >
          <ShowTheMath terms={result.scoreTerms} score={result.score} verdict={result.verdict} />
        </ResultSection>
        </details>

        <ResultSection
          id="result-actions"
          title="What to do now"
          description="Tick the steps as you take them."
        >
          <ContextGuidance result={result} />
          <ActionChecklist actions={result.actions} />
        </ResultSection>

        <ResultSection
          id="result-tricks"
          title="Tricks used"
          description="The techniques this message relies on."
        >
          <TricksUsed tricks={result.tricks} />
        </ResultSection>

        <ResultSection
          id="result-categories"
          title="Risk by category"
          description="Independent heuristic indices for each category."
        >
          <CategoryBar scores={categoryScores} />
        </ResultSection>

        <ResultSection
          id="result-save"
          title="Keep this analysis"
          description="Everything below stays on this device."
        >
          <SaveButtons result={result} onSaved={onSaved} />
        </ResultSection>
      </div>
    </div>
  );
}
