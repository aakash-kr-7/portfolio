/** The parts of MENO's rank.js this page uses. */
export interface Memory { id: string; title: string; body: string; cues: string[]; evidence: Array<{ path: string; quote: string }>; replaces: string[]; retired: string }
export interface Hit { memory: Memory; score: number; via: Memory | null; weak: boolean }
export const MENO_SETTINGS: unknown;
export function menoRank(settings: unknown): {
  Index: new (memories: Memory[]) => { similar(fresh: Memory): Memory[] };
  recall(memories: Memory[], query: string): { hits: Hit[] };
  /** The line where a quote stands in a file now, or null. */
  findLines(text: string, quote: string): number | null;
};
