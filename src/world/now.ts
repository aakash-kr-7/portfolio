/**
 * What the reader has done on the page, for the building to act out. The page writes here and the floors read it every
 * frame, so neither has to wait for the other: the 3D can arrive late, or never, and nothing on the page minds.
 */
/** One thing on a day. The same id is the same block, wherever it moves to. */
export interface Block { id: string; text: string; when: string; c: string; done?: boolean }
export interface Post { id: string; who: string; text: string; c: string; /** it went past something newer */ up?: boolean }
/** Something done with no connection, waiting its turn. */
export interface Held { id: number; text: string; sent: boolean }

export const now = {
  /** V's board: what the chat made of the day, and what the scheduler did */ talk: [] as Block[], plan: [] as Block[],
  /** the last message to V, and how many there have been */ said: '', saidN: 0,
  /** the feed in order, best first */ feed: [] as Post[], /** a friend's post is in your plan */ added: false,
  outbox: [] as Held[], online: true,
  /** what the last pull request tried to sneak past */ change: 'clean' as 'clean' | 'key' | 'risky' | 'test',
};
