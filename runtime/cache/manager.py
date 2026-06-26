"""
runtime/cache/manager.py
Caching system for performance optimization.

Phase 5.1: Performance Optimization
"""

from __future__ import annotations

import hashlib
import time
from dataclasses import dataclass
from typing import Any, Callable, Dict, Generic, Optional, TypeVar

from runtime.interfaces import Result

T = TypeVar("T")


@dataclass
class CacheEntry(Generic[T]):
    """Cache entry with metadata."""

    key: str
    value: T
    created_at: float
    expires_at: Optional[float]
    hit_count: int = 0


class CacheManager(Generic[T]):
    """
    Generic caching manager with multiple strategies.

    Features:
    - TTL-based expiration
    - LRU eviction
    - Size-based limits
    - Hit/miss tracking
    """

    def __init__(
        self,
        max_size: int = 1000,
        default_ttl_seconds: Optional[int] = 300,
    ) -> None:
        self._max_size = max_size
        self._default_ttl = default_ttl_seconds
        self._cache: Dict[str, CacheEntry[T]] = {}
        self._hits = 0
        self._misses = 0

    def get(self, key: str) -> Optional[T]:
        """Get value from cache."""
        entry = self._cache.get(key)

        if entry is None:
            self._misses += 1
            return None

        # Check expiration
        if entry.expires_at and time.time() > entry.expires_at:
            del self._cache[key]
            self._misses += 1
            return None

        # Update hit count
        entry.hit_count += 1
        self._hits += 1

        return entry.value

    def set(
        self,
        key: str,
        value: T,
        ttl_seconds: Optional[int] = None,
    ) -> None:
        """Set value in cache."""
        ttl = ttl_seconds if ttl_seconds is not None else self._default_ttl

        expires_at = time.time() + ttl if ttl else None

        # Evict if at capacity (LRU)
        if len(self._cache) >= self._max_size and key not in self._cache:
            self._evict_lru()

        self._cache[key] = CacheEntry(
            key=key,
            value=value,
            created_at=time.time(),
            expires_at=expires_at,
        )

    def delete(self, key: str) -> bool:
        """Delete entry from cache."""
        if key in self._cache:
            del self._cache[key]
            return True
        return False

    def clear(self) -> None:
        """Clear all cache entries."""
        self._cache.clear()
        self._hits = 0
        self._misses = 0

    def get_or_compute(
        self,
        key: str,
        compute_fn: Callable[[], T],
        ttl_seconds: Optional[int] = None,
    ) -> T:
        """Get from cache or compute and store."""
        cached = self.get(key)
        if cached is not None:
            return cached

        value = compute_fn()
        self.set(key, value, ttl_seconds)
        return value

    async def get_or_compute_async(
        self,
        key: str,
        compute_fn: Callable[[], Any],
        ttl_seconds: Optional[int] = None,
    ) -> Result[T, Exception]:
        """Async version of get_or_compute."""
        cached = self.get(key)
        if cached is not None:
            return Result.ok(cached)

        try:
            value = await compute_fn()
            self.set(key, value, ttl_seconds)
            return Result.ok(value)
        except Exception as e:
            return Result.err(e)

    def get_stats(self) -> Dict[str, Any]:
        """Get cache statistics."""
        total = self._hits + self._misses
        hit_rate = (self._hits / total * 100) if total > 0 else 0

        return {
            "size": len(self._cache),
            "max_size": self._max_size,
            "hits": self._hits,
            "misses": self._misses,
            "hit_rate_percent": round(hit_rate, 2),
            "entries": [
                {
                    "key": e.key,
                    "hit_count": e.hit_count,
                    "age_seconds": time.time() - e.created_at,
                }
                for e in self._cache.values()
            ],
        }

    def _evict_lru(self) -> None:
        """Evict least recently used entry."""
        if not self._cache:
            return

        # Find entry with lowest hit count and oldest creation time
        lru_entry = min(
            self._cache.values(),
            key=lambda e: (e.hit_count, e.created_at),
        )
        del self._cache[lru_entry.key]

    def generate_key(self, *args: Any) -> str:
        """Generate cache key from arguments."""
        key_data = "|".join(str(a) for a in args)
        return hashlib.md5(key_data.encode()).hexdigest()

    def invalidate_pattern(self, pattern: str) -> int:
        """Invalidate all keys matching pattern."""
        import re

        to_delete = [k for k in self._cache.keys() if re.search(pattern, k)]
        for k in to_delete:
            del self._cache[k]

        return len(to_delete)

    def cleanup_expired(self) -> int:
        """Remove expired entries. Returns count removed."""
        now = time.time()
        expired = [
            k for k, e in self._cache.items()
            if e.expires_at and now > e.expires_at
        ]
        for k in expired:
            del self._cache[k]
        return len(expired)
