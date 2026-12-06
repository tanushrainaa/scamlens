/**
 * The privacy promise banner.
 *
 * Dismissible — once dismissed it stays dismissed for this browser. The rest of
 * the app never relies on it: the disclaimer in the footer is always present.
 */

import { useEffect, useState } from 'react';

const DISMISS_KEY = 'scamlens:privacy-dismissed';

function isDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function PrivacyBanner(): JSX.Element | null {
  const [visible, setVisible] = useState<boolean>(() => !isDismissed());

  useEffect(() => {
    if (!visible) {
      try {
        window.localStorage.setItem(DISMISS_KEY, '1');
      } catch {
        // Storage unavailable: the banner simply stays dismissible in memory.
      }
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <div role="status" className="workspace-banner">
      <div className="privacy-note">
        <span aria-hidden="true" className="privacy-mark">
          ◈
        </span>
        <p className="flex-1">
          <strong className="font-semibold">Your message never leaves this device.</strong> ScamLens runs
          entirely in your browser. Analyse text or a link to see its evidence. Verify independently, even when few indicators appear.
        </p>
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="secondary-button"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
