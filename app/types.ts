export type WeeklyBias = "bullish" | "bearish";
export type TradeType = "aio" | "cct";

export type WeeklyBullishStructure = {
  tradeType: TradeType;
  bigStructure: "hl" | "middle_to_double_top" | "at_double_top";
  smallStructure: "hl" | "middle_to_double_top" | "at_double_top";
  aioTargetNearDoubleTop?: boolean;
  cctNearDailyDoubleBottomOrPrev?: boolean;
};

export type WeeklyBearishStructure = {
  tradeType: TradeType;
  bigStructure: "lh" | "middle_to_double_bottom" | "at_double_bottom";
  smallStructure: "lh" | "middle_to_double_bottom" | "at_double_bottom";
  aioTargetNearDoubleBottom?: boolean;
  cctNearDailyDoubleTopOrPrev?: boolean;
};

export type DailyBullish = {
  tradeType: TradeType;
  aioPosition?: "bottom" | "middle" | "rejecting_prev";
  cctPosition?: "top" | "rejecting_prev";
};

export type DailyBearish = {
  tradeType: TradeType;
  aioPosition?: "top" | "middle" | "rejecting_prev";
  cctPosition?: "bottom" | "rejecting_prev";
};

export type EntryBullish = {
  bull4h?: boolean;
  bull2h?: boolean;
  bull1h?: boolean;
  bull30m?: boolean;
  bull15m?: boolean;
  cleanHl1h?: boolean;
  cleanHl2h?: boolean;
  engulfHl1h?: boolean;
  engulfHl2h?: boolean;
  confirm15mBullish?: boolean;
};

export type EntryBearish = {
  bear4h?: boolean;
  bear2h?: boolean;
  bear1h?: boolean;
  bear30m?: boolean;
  bear15m?: boolean;
  cleanLh1h?: boolean;
  cleanLh2h?: boolean;
  engulfLh1h?: boolean;
  engulfLh2h?: boolean;
  confirm15mBearish?: boolean;
};

export type ChecklistImages = {
  weeklyChart?: string; // base64
  dailyChart?: string;
  entryChart?: string;
};

export type ChecklistState = {
  weeklyBias: WeeklyBias;
  weeklyBullish: WeeklyBullishStructure;
  weeklyBearish: WeeklyBearishStructure;
  dailyBullish: DailyBullish;
  dailyBearish: DailyBearish;
  entryBullish: EntryBullish;
  entryBearish: EntryBearish;
  images: ChecklistImages;
};

export const DEFAULT_STATE: ChecklistState = {
  weeklyBias: "bullish",
  weeklyBullish: {
    tradeType: "aio",
    bigStructure: "middle_to_double_top",
    smallStructure: "middle_to_double_top",
    aioTargetNearDoubleTop: undefined,
    cctNearDailyDoubleBottomOrPrev: undefined
  },
  weeklyBearish: {
    tradeType: "aio",
    bigStructure: "middle_to_double_bottom",
    smallStructure: "middle_to_double_bottom",
    aioTargetNearDoubleBottom: undefined,
    cctNearDailyDoubleTopOrPrev: undefined
  },
  dailyBullish: {
    tradeType: "aio",
    aioPosition: "bottom",
    cctPosition: "top"
  },
  dailyBearish: {
    tradeType: "aio",
    aioPosition: "top",
    cctPosition: "bottom"
  },
  entryBullish: {},
  entryBearish: {},
  images: {}
};

export type TradeResult = {
  status?: "win" | "loss";
  riskAmount?: number; // Amount risked in $
  profitLoss?: number; // Profit (positive) or loss (negative) in $
};

export type Submission = {
  id: string;
  timestamp: number;
  data: ChecklistState;
  tradeResult?: TradeResult;
};

export const STORAGE_KEY = "trading-checklist-state-v1";
export const SUBMISSIONS_KEY = "trading-checklist-submissions-v1";
export const ACCOUNT_BALANCE_KEY = "trading-account-balance-v1";


