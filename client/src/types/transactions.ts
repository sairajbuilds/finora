export type TransactionType = "income" | "expense";

export interface Transaction {
  _id: string;
  user: string;
  type: TransactionType;
  title: string;
  amount: number;
  category: string;
  description?: string;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionSummary {
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  transactionCount: number;
}

export interface TransactionPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TransactionPayload {
  type: TransactionType;
  title: string;
  amount: number;
  category: string;
  description?: string;
  date: string;
}

export interface TransactionListResponse {
  success: boolean;
  data: {
    transactions: Transaction[];
    pagination: TransactionPagination;
  };
}

export interface TransactionSummaryResponse {
  success: boolean;
  data: TransactionSummary;
}