import type { ByteMood, Interactable, InteractableId } from "@/types/game";

/** Typed event channel between React UI and Phaser scenes. */
export interface BusEvents {
  "boot:progress": number;
  "hub:ready": void;
  "hub:near": Interactable | null;
  "hub:interact": InteractableId;
  "hub:shard": string;
  "hub:pos": { x: number; y: number };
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
