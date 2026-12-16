import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import type { WatchlistRepository } from './watchlist.repository';

const DEFAULT_SYMBOLS = ['AAPL', 'NVDA'];

@Injectable()
export class FileWatchlistRepository implements WatchlistRepository {
  private readonly logger = new Logger(FileWatchlistRepository.name);
  private readonly filePath = path.resolve(
    process.cwd(),
    process.env['WATCHLIST_FILE_PATH'] || 'data/watchlist.json',
  );
  private cache: string[] | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  getSymbols(): Promise<string[]> {
    return this.enqueue(async () => [...(await this.load())]);
  }

  addSymbol(symbol: string): Promise<string[]> {
    return this.enqueue(async () => {
      const symbols = await this.load();
      if (symbols.includes(symbol)) return [...symbols];
      const next = [...symbols, symbol];
      await this.persist(next);
      return [...next];
    });
  }

  removeSymbol(symbol: string): Promise<string[]> {
    return this.enqueue(async () => {
      const symbols = await this.load();
      if (!symbols.includes(symbol)) return [...symbols];
      const next = symbols.filter((s) => s !== symbol);
      await this.persist(next);
      return [...next];
    });
  }

  /** Serializes every operation so reads/writes never interleave. */
  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async load(): Promise<string[]> {
    if (this.cache) return this.cache;
    try {
      const parsed: unknown = JSON.parse(await fs.readFile(this.filePath, 'utf8'));
      if (Array.isArray(parsed) && parsed.every((s) => typeof s === 'string')) {
        this.cache = parsed;
        return parsed;
      }
      this.logger.warn('watchlist.json has unexpected shape; resetting to defaults');
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.logger.warn(`Could not read watchlist.json (${(err as Error).message}); using defaults`);
      }
    }
    const defaults = [...DEFAULT_SYMBOLS];
    await this.persist(defaults);
    return defaults;
  }

  /** Atomic write: temp file then rename. */
  private async persist(symbols: string[]): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(symbols, null, 2), 'utf8');
    await fs.rename(tmp, this.filePath);
    this.cache = symbols;
  }
}
