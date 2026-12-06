import type { AnalysisRequest, AnalysisResponse } from './protocol';
import type { AnalysisResult } from '../engine/types';

type Port = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror' | 'onmessageerror'>;

export function createAnalysisClient(createPort: () => Port) {
  let current: Port | undefined;
  let nextId = 0;
  const cancel = () => {
    nextId += 1;
    current?.terminate();
    current = undefined;
  };
  return {
    cancel,
    run(text: string, done: (result: AnalysisResult) => void, failed: () => void) {
      cancel();
      const id = nextId;
      const finish = (response?: AnalysisResponse) => {
        if (id !== nextId || (response && response.id !== id)) return;
        cancel();
        if (response && 'result' in response) done(response.result);
        else failed();
      };
      try {
        current = createPort();
        current.onmessage = (event: MessageEvent<AnalysisResponse>) => finish(event.data);
        current.onerror = () => finish();
        current.onmessageerror = () => finish();
        const request: AnalysisRequest = { id, text };
        current.postMessage(request);
      } catch {
        finish();
      }
    },
  };
}

export const browserAnalysisClient = () =>
  createAnalysisClient(() => new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' }));
