import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FileWatchlistRepository } from './file-watchlist.repository';

describe('FileWatchlistRepository', () => {
  let dir: string;
  let file: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'sarwa-watchlist-'));
    file = join(dir, 'nested', 'watchlist.json');
    vi.stubEnv('WATCHLIST_FILE_PATH', file);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  });

  it('seeds defaults and persists them on first read', async () => {
    const repo = new FileWatchlistRepository();
    expect(await repo.getSymbols()).toEqual(['AAPL', 'NVDA']);
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual(['AAPL', 'NVDA']);
  });

  it('add and remove are idempotent', async () => {
    const repo = new FileWatchlistRepository();
    expect(await repo.addSymbol('MSFT')).toEqual(['AAPL', 'NVDA', 'MSFT']);
    expect(await repo.addSymbol('MSFT')).toEqual(['AAPL', 'NVDA', 'MSFT']);
    expect(await repo.removeSymbol('NVDA')).toEqual(['AAPL', 'MSFT']);
    expect(await repo.removeSymbol('NVDA')).toEqual(['AAPL', 'MSFT']);
  });

  it('persists across instances', async () => {
    await new FileWatchlistRepository().addSymbol('TSLA');
    expect(await new FileWatchlistRepository().getSymbols()).toEqual([
      'AAPL',
      'NVDA',
      'TSLA',
    ]);
  });

  it('preserves an explicit empty list', async () => {
    const repo = new FileWatchlistRepository();
    await repo.removeSymbol('AAPL');
    await repo.removeSymbol('NVDA');
    expect(await new FileWatchlistRepository().getSymbols()).toEqual([]);
  });

  it('resets to defaults when the file has an unexpected shape', async () => {
    await new FileWatchlistRepository().getSymbols();
    await writeFile(file, '{"nope":true}', 'utf8');
    expect(await new FileWatchlistRepository().getSymbols()).toEqual([
      'AAPL',
      'NVDA',
    ]);
  });

  it('serializes concurrent writes', async () => {
    const repo = new FileWatchlistRepository();
    await Promise.all([
      repo.addSymbol('A'),
      repo.addSymbol('B'),
      repo.addSymbol('C'),
    ]);
    expect(await repo.getSymbols()).toEqual(['AAPL', 'NVDA', 'A', 'B', 'C']);
  });
});
