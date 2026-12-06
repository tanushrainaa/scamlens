import { CATEGORIES, CATEGORY_LABEL, type Category } from '../../engine/types';

export function CategoryBar({ scores }: { scores: Readonly<Record<Category, number>> }): JSX.Element {
  return (
    <ul className="metric-bars" aria-label="Category risk indices">
      {CATEGORIES.map((category) => (
        <li key={category}>
          <span>{CATEGORY_LABEL[category]}</span>
          <span className="metric-track" aria-hidden="true"><span className="metric-fill" style={{ width: `${scores[category]}%` }} /></span>
          <strong>{scores[category]}/100</strong>
        </li>
      ))}
    </ul>
  );
}
