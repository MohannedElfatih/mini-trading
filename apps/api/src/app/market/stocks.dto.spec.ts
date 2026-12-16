import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { StockHistoryQueryDto, SymbolParamDto } from './stocks.dto';

describe('SymbolParamDto', () => {
  it('trims and uppercases', async () => {
    const dto = plainToInstance(SymbolParamDto, { symbol: '  aapl ' });
    expect(dto.symbol).toBe('AAPL');
    expect(await validate(dto)).toHaveLength(0);
  });

  it.each(['AA PL', 'AAPL!', '$$', '', 'WAYTOOLONGSYM', 'A/B'])(
    'rejects %j',
    async (symbol) => {
      const dto = plainToInstance(SymbolParamDto, { symbol });
      expect(await validate(dto)).not.toHaveLength(0);
    },
  );

  it('allows dots and dashes', async () => {
    const dto = plainToInstance(SymbolParamDto, { symbol: 'brk.b' });
    expect(dto.symbol).toBe('BRK.B');
    expect(await validate(dto)).toHaveLength(0);
  });
});

describe('StockHistoryQueryDto', () => {
  it('defaults the period to 1D', async () => {
    const dto = plainToInstance(StockHistoryQueryDto, {});
    expect(dto.period).toBe('1D');
    expect(await validate(dto)).toHaveLength(0);
  });

  it.each(['1D', '1W', '1M', '3M', '1Y', 'ALL'])(
    'accepts %s',
    async (period) => {
      const dto = plainToInstance(StockHistoryQueryDto, { period });
      expect(await validate(dto)).toHaveLength(0);
    },
  );

  it.each(['2D', '1d', 'forever', ''])('rejects %j', async (period) => {
    const dto = plainToInstance(StockHistoryQueryDto, { period });
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
