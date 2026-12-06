import { analyze } from '../engine/analyze';
import type { AnalysisRequest, AnalysisResponse } from './protocol';

self.addEventListener('message', (event: MessageEvent<AnalysisRequest>) => {
  const { id, text } = event.data;
  let response: AnalysisResponse;
  try {
    response = { id, result: analyze(text) };
  } catch {
    response = { id, failed: true };
  }
  self.postMessage(response);
});
