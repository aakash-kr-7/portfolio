/** The opening's own script, written inline in index.html so it can play before this bundle arrives. */
interface Window {
  __opening?: {
    /** True once the name has left the screen, or when there was no opening at all. */
    over: boolean;
    /** Hands over what to play as the name leaves. Runs straight away if it already has. */
    ready(play: () => void): void;
  };
}
