import { useState } from 'react';
import type { AnalysisResult } from '../../engine/types';

const responses = {
  received: 'Pause. Verify the request through a contact you already trust, such as the official app or a known phone number.',
  opened: 'Close the page. Leave any downloaded files unopened. If you installed something, use your device’s security tools or get help from someone you trust.',
  shared: 'Open the affected service separately. Change exposed credentials, end unfamiliar sessions and check recovery settings.',
  paid: 'Contact your bank or payment provider promptly using its official app or number. Keep your receipt and report the transaction.',
};

export function ContextGuidance({ result }: { result: AnalysisResult }) {
  const [situation, setSituation] = useState<keyof typeof responses>('received');
  return <div className="case-row mb-3">
    <label className="control-row">Your situation
      <select className="field" value={situation} onChange={(e) => setSituation(e.target.value as keyof typeof responses)}>
        <option value="received">I received a request</option><option value="opened">I opened a link</option>
        <option value="shared">I shared information</option><option value="paid">I made a payment</option>
      </select>
    </label>
    <p className="studio-note" role="status">{responses[situation]}</p>
    {situation === 'received' && result.urls.some((url) => url.shortened) && <p className="studio-note">A shortened link hides its final destination. Use a separately verified address.</p>}
  </div>;
}
