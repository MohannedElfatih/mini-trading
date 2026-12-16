import { TIMEFRAMES, type Timeframe } from '@sarwa/shared';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';

export class ListStocksQueryDto {
  @IsOptional()
  @IsString()
  q?: string;
}

export class SymbolParamDto {
  @Transform(({ value }) => String(value).trim().toUpperCase())
  @IsString()
  @Matches(/^[A-Za-z0-9.-]{1,10}$/)
  symbol!: string;
}

export class StockHistoryQueryDto {
  @IsOptional()
  @IsIn(TIMEFRAMES)
  period: Timeframe = '1D';
}
