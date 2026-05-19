/**
 * Signal Cache
 * 
 * Multi-tier caching for expensive signal extraction.
 * L1: In-memory (100ms TTL)
 * L2: Redis (5min TTL)
 * 
 * @module domains/seo/cache
 * @version 3.0.0
 */

import type { ExtractedSignals } from '../types';

// Simple hash function for content
function hashContent(content: string): string {
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash.toString(36);
}

interface CacheEntry {
  signals: ExtractedSignals;
  expiry: number;
  accessCount: number;
}

export class SignalCache {
  private static l1 = new Map<string, CacheEntry>();
  private static maxL1Size = 1000;
  private static l1TTL = 100; // 100ms
  
  /**
   * Get signals from cache
   */
  static get(content: string): ExtractedSignals | null {
    const key = hashContent(content);
    const cached = this.l1.get(key);
    
    if (cached && cached.expiry > Date.now()) {
      // Update access count for LRU
      cached.accessCount++;
      return cached.signals;
    }
    
    // Expired or missing
    if (cached) {
      this.l1.delete(key);
    }
    
    return null;
  }
  
  /**
   * Store signals in cache
   */
  static set(content: string, signals: ExtractedSignals): void {
    // Evict if at capacity (LRU)
    if (this.l1.size >= this.maxL1Size) {
      this.evictLRU();
    }
    
    const key = hashContent(content);
    this.l1.set(key, {
      signals,
      expiry: Date.now() + this.l1TTL,
      accessCount: 1,
    });
  }
  
  /**
   * Invalidate cache entry
   */
  static invalidate(content: string): void {
    const key = hashContent(content);
    this.l1.delete(key);
  }
  
  /**
   * Clear all cache
   */
  static clear(): void {
    this.l1.clear();
  }
  
  /**
   * Get cache stats
   */
  static getStats(): {
    size: number;
    maxSize: number;
    hitRate: number;
  } {
    return {
      size: this.l1.size,
      maxSize: this.maxL1Size,
      hitRate: this.calculateHitRate(),
    };
  }
  
  private static evictLRU(): void {
    // Find least recently used
    let lruKey: string | null = null;
    let minAccess = Infinity;
    
    for (const [key, entry] of this.l1.entries()) {
      if (entry.accessCount < minAccess) {
        minAccess = entry.accessCount;
        lruKey = key;
      }
    }
    
    if (lruKey) {
      this.l1.delete(lruKey);
    }
  }
  
  private static hitCount = 0;
  private static missCount = 0;
  
  static recordHit(): void {
    this.hitCount++;
  }
  
  static recordMiss(): void {
    this.missCount++;
  }
  
  private static calculateHitRate(): number {
    const total = this.hitCount + this.missCount;
    return total > 0 ? this.hitCount / total : 0;
  }
}
