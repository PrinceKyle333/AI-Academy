import type { ByteMood, Interactable, InteractableId, RegionId } from "@/types/game";

/** Typed event channel between React UI and Phaser scenes. */
export interface BusEvents {
  "boot:progress": number;
  /** A region scene finished building and is playable. */
  "world:ready": RegionId;
  "world:near": Interactable | null;
  "world:interact": InteractableId;
  "world:pos": { region: RegionId; x: number; y: number };
  /** React asks the running scene to fade out and switch to another region. */
  "world:travel": RegionId;
  "ui:interact": void;
  "scene:event": string;
  "byte:mood": ByteMood;
}

type Handler<T> = (payload: T) => void;

class Bus {
  private handlers = new Map<keyof BusEvents, Set<Handler<never>>>();

  on<K extends keyof BusEvents>(event: K, fn: Handler<BusEvents[K]>): () => void {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(fn as Handler<never>);
    return () => this.handlers.get(event)?.delete(fn as Handler<never>);
  }

  emit<K extends keyof BusEvents>(event: K, ...payload: BusEvents[K] extends void ? [] : [BusEvents[K]]) {
    this.handlers.get(event)?.forEach((fn) => (fn as Handler<unknown>)(payload[0]));
  }
}

export const bus = new Bus();

/** Shared mutable flags the scene polls every frame (cheaper than events for continuous state). */
export const bridge = { locked: false };
