import type { AnalysisResult } from '../engine/types';

export interface AnalysisRequest { id: number; text: string }
export type AnalysisResponse = { id: number; result: AnalysisResult } | { id: number; failed: true };
