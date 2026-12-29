export type FlagLevel = "critical" | "caution" | "info";

export type FlagCode =
  | "large_move"
  | "notable_move"
  | "volume_spike"
  | "new_20d_high"
  | "new_20d_low";

export interface Flag {
  code: FlagCode;
  label: string;
  level: FlagLevel;
}

export interface StockInfo {
  symbol: string;
  name: string;
  sector: string | null;
}

export interface BriefFacts {
  close: number;
  previousClose: number;
  dayChangePct: number;
  volume: number;
  averageVolume20: number;
  volumeRatio: number;
  high20: number;
  low20: number;
}

export type BriefItemStatus = "ok" | "not_enough_history" | "no_data";

export interface BriefItem extends StockInfo {
  status: BriefItemStatus;
  tradingDays: number;
  facts: BriefFacts | null;
  flags: Flag[];
  highestLevel: FlagLevel | null;
  sentence: string;
}

export interface Brief {
  date: string;
  items: BriefItem[];
}
