/**
 * cache.service.ts
 *
 * Caching service for frequently-accessed data.
 * Reduces database load and improves API response times.
 *
 * Supports:
 * - In-memory cache (for development/single-process)
 * - Redis cache (for distributed deployments)
 */

import { Injectable, Logger } from '@nestjs/common';

export interface CacheOptions {
    /** Time-to-live in seconds */
    ttl?: number;
    /** Cache key */
    key: string;
}

/**
 * In-memory cache storage (development only).
 * For production, use Redis via environment variable.
 */
class MemoryCache {
    private store = new Map<string, { data: any; expiresAt: number }>();

    get(key: string): any {
        const entry = this.store.get(key);
        if (!entry) return null;

        if (Date.now() > entry.expiresAt) {
            this.store.delete(key);
            return null;
        }

        return entry.data;
    }

    set(key: string, data: any, ttlSeconds = 3600): void {
        this.store.set(key, {
            data,
            expiresAt: Date.now() + ttlSeconds * 1000,
        });
    }

    delete(key: string): void {
        this.store.delete(key);
    }

    deletePattern(pattern: string): void {
        const regex = new RegExp(pattern);
        for (const key of this.store.keys()) {
            if (regex.test(key)) {
                this.store.delete(key);
            }
        }
    }

    clear(): void {
        this.store.clear();
    }

    size(): number {
        return this.store.size;
    }
}

@Injectable()
export class CacheService {
    private logger = new Logger(CacheService.name);
    private memoryCache = new MemoryCache();
    private isEnabled = process.env.CACHE_ENABLED !== 'false';
    private useRedis = !!process.env.REDIS_URL;

    /**
     * Get a value from cache.
     * @returns Value if found, null otherwise
     */
    async get<T = any>(key: string): Promise<T | null> {
        if (!this.isEnabled) return null;

        try {
            if (this.useRedis) {
                // TODO: Implement Redis client
                return null;
            }

            return this.memoryCache.get(key);
        } catch (err) {
            this.logger.error(`Cache get failed for ${key}:`, err);
            return null;
        }
    }

    /**
     * Set a value in cache.
     * @param key Cache key
     * @param value Value to cache
     * @param ttlSeconds Time-to-live in seconds (default: 1 hour)
     */
    async set<T = any>(
        key: string,
        value: T,
        ttlSeconds = 3600,
    ): Promise<void> {
        if (!this.isEnabled) return;

        try {
            if (this.useRedis) {
                // TODO: Implement Redis client
                return;
            }

            this.memoryCache.set(key, value, ttlSeconds);
            this.logger.debug(
                `Cache set: ${key} (TTL: ${ttlSeconds}s)`,
            );
        } catch (err) {
            this.logger.error(`Cache set failed for ${key}:`, err);
        }
    }

    /**
     * Delete a key from cache.
     */
    async delete(key: string): Promise<void> {
        if (!this.isEnabled) return;

        try {
            if (this.useRedis) {
                // TODO: Implement Redis client
                return;
            }

            this.memoryCache.delete(key);
        } catch (err) {
            this.logger.error(`Cache delete failed for ${key}:`, err);
        }
    }

    /**
     * Delete all keys matching a pattern (e.g., 'equb:*').
     */
    async deletePattern(pattern: string): Promise<void> {
        if (!this.isEnabled) return;

        try {
            if (this.useRedis) {
                // TODO: Implement Redis client with SCAN
                return;
            }

            this.memoryCache.deletePattern(pattern);
            this.logger.debug(`Cache invalidated: ${pattern}`);
        } catch (err) {
            this.logger.error(`Cache deletePattern failed for ${pattern}:`, err);
        }
    }

    /**
     * Get or fetch: Returns cached value or fetches and caches result.
     *
     * Usage:
     *   const formats = await cache.getOrFetch(
     *     'equb-formats',
     *     () => repo.findFormats(),
     *     3600
     *   );
     */
    async getOrFetch<T = any>(
        key: string,
        fetcher: () => Promise<T>,
        ttlSeconds = 3600,
    ): Promise<T> {
        // Try to get from cache
        const cached = await this.get<T>(key);
        if (cached !== null) {
            this.logger.debug(`Cache hit: ${key}`);
            return cached;
        }

        // Not cached, fetch and cache
        this.logger.debug(`Cache miss: ${key}, fetching...`);
        const result = await fetcher();
        await this.set(key, result, ttlSeconds);
        return result;
    }

    /**
     * Cache size (memory cache only).
     */
    getSize(): number {
        return this.memoryCache.size();
    }

    /**
     * Clear all cached data.
     */
    async clear(): Promise<void> {
        this.memoryCache.clear();
        this.logger.log('Cache cleared');
    }
}

/**
 * Decorator for method result caching.
 *
 * Usage:
 *   @Cacheable({ key: 'equb-formats', ttl: 3600 })
 *   async getFormats() {
 *     return this.repo.findFormats();
 *   }
 */
export function Cacheable(options: CacheOptions) {
    return (_target: any, _propertyName: string, descriptor: PropertyDescriptor) => {
        const originalMethod = descriptor.value as Function;

        descriptor.value = async function(this: any, ...args: any[]) {
            const cache = this.cache as CacheService;
            if (!cache) {
                return originalMethod.apply(this, args);
            }

            return cache.getOrFetch(
                options.key,
                () => originalMethod.apply(this, args),
                options.ttl || 3600,
            );
        };

        return descriptor;
    };
}
