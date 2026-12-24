import type { SceneOptions, SystemScene } from '../system/scene';
import { watchPace } from './pace';

/** What the rest of the page asks of the map. Safe to call before the map exists. */
export interface Stage {
  setPath(path: string[] | null, progress?: number): void;
  setProgress(p: number): void;
  setOrbit(o: number): void;
}

const LATE_MS = 9000;

/** Extras the scene may offer; each one is optional, so the page never depends on them. */
type Extras = Partial<{ warmUp(): Promise<void>; setQuality(level: number): void; powerOn(): void }>;

/**
 * The 3D map, fetched in the background. The page asks for paths and progress from the first
 * moment; whatever it last asked for is applied when the map arrives. If the map can't load or
 * start, a still picture of it takes its place and everything else carries on.
 */
export class LazyStage implements Stage {
  private scene: SystemScene | null = null;
  private path: string[] | null = null;
  private progress = 0;
  private orbit = 0;

  setPath(path: string[] | null, progress = 0): void { this.path = path; this.progress = progress; this.scene?.setPath(path, progress); }
  setProgress(p: number): void { this.progress = p; this.scene?.setProgress(p); }
  setOrbit(o: number): void { this.orbit = o; this.scene?.setOrbit(o); }

  /** Starts the download now, but builds the map only after `quiet`, so it never stutters the opening. */
  async load(canvas: HTMLCanvasElement, labels: HTMLElement, opts: SceneOptions, quiet: Promise<void>): Promise<void> {
    const root = document.documentElement;
    // On a connection that stalls, the picture stands in until the map does arrive.
    const late = setTimeout(() => root.classList.add('stage-late'), LATE_MS);
    try {
      const [sys] = await Promise.all([import('../system/scene'), quiet]);
      const scene = new sys.SystemScene(canvas, labels, opts);
      const extras = scene as Extras;
      if (opts.still) { scene.renderOnce(); root.classList.add('stage-on'); return; }
      // A failed warm-up only means a rougher start, so the map is shown either way.
      await extras.warmUp?.().catch((err) => console.warn('Map warm-up failed.', err));
      scene.setOrbit(this.orbit);
      if (this.path) scene.setPath(this.path, this.progress);
      this.scene = scene;
      root.classList.add('stage-on');
      extras.powerOn?.();
      if (extras.setQuality) watchPace(canvas, (level) => extras.setQuality?.(level));
    } catch (err) {
      console.warn('The 3D map could not start, showing its picture instead.', err);
      labels.replaceChildren();
      root.classList.add('no-webgl');
    } finally {
      clearTimeout(late);
      root.classList.remove('stage-late');
    }
  }
}
