/**
 * The always-visible risk disclaimer.
 *
 * It sits in the footer on every route so a verdict can never be read without the
 * caveat next to it.
 */

export function Disclaimer(): JSX.Element {
  return (
    <footer className="workspace-footer">
      <span>ScamLens is a risk-assessment tool, not a guarantee.</span>
      <span>Processing stays on this device.</span>
    </footer>
  );
}
