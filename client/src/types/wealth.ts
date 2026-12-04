export type HoldingType = "asset" | "liability";

export type HoldingCategory =
  | "cash"
  | "bank_account"
  | "investment"
  | "property"
  | "vehicle"
  | "other_asset"
  | "loan"
  | "credit_card"
  | "other_liability";

export interface Holding {
  _id: string;
  user: string;
  name: string;
  type: HoldingType;
  category: HoldingCategory;
  value: number;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HoldingPayload {
  name: string;
  type?: HoldingType;
  category: HoldingCategory;
  value: number;
  description?: string;
}

export interface WealthOverview {
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  holdingsCount: number;
}

export interface WealthOverviewResponse {
  success: boolean;
  data: {
    overview: WealthOverview;
  };
}

export interface HoldingPagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface HoldingsResponse {
  success: boolean;
  data: {
    holdings: Holding[];
    pagination: HoldingPagination;
  };
}

export interface NetWorthSnapshot {
  _id: string;
  user: string;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  snapshotDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface NetWorthHistoryResponse {
  success: boolean;
  data: {
    snapshots: NetWorthSnapshot[];
    pagination: HoldingPagination;
  };
}

export interface SnapshotResponse {
  success: boolean;
  data: {
    snapshot: NetWorthSnapshot;
  };
}