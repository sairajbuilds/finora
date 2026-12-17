import { useMemo, useState } from "react";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Filter,
  Eye,
  Pencil,
  Plus,
  ReceiptText,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
  type LucideIcon,
} from "lucide-react";
import { format } from "date-fns";
import { AxiosError } from "axios";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";
import TransactionFormModal from "../../components/transactions/TransactionFormModal";
import { useConfirmDialog } from "../../components/common/ConfirmDialog";
import { useAuth } from "../../context/AuthContext";
import MonthlySpendingReport from "../../components/transactions/MonthlySpendingRoute";

import type {
  Transaction,
  TransactionListResponse,
  TransactionPayload,
  TransactionPagination,
  TransactionSummary,
  TransactionSummaryResponse,
  TransactionType,
} from "../../types/transactions";

type SortOption = "newest" | "oldest" | "highest" | "lowest";

interface ApiError {
  message?: string;
}

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const commonCategories = [
  "Salary",
  "Freelance",
  "Business",
  "Investment",
  "Gift",
  "Other Income",
  "Food",
  "Transportation",
  "Shopping",
  "Housing",
  "Bills",
  "Entertainment",
  "Healthcare",
  "Education",
  "Travel",
  "Other Expense",
];

const defaultSummary: TransactionSummary = {
  totalIncome: 0,
  totalExpenses: 0,
  netCashFlow: 0,
  transactionCount: 0,
};

function formatCurrency(amount: number) {
  return currencyFormatter.format(amount);
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ApiError | undefined;
    return data?.message || fallback;
  }

  return fallback;
}

function SummaryCard({
  title,
  amount,
  subtitle,
  icon: Icon,
  variant,
}: {
  title: string;
  amount: string;
  subtitle: string;
  icon: LucideIcon;
  variant: "neutral" | "income" | "expense";
}) {
  const styles = {
    neutral: {
      icon: "bg-zinc-100 text-zinc-700",
      amount: "text-zinc-900",
    },
    income: {
      icon: "bg-emerald-50 text-emerald-600",
      amount: "text-emerald-700",
    },
    expense: {
      icon: "bg-rose-50 text-rose-600",
      amount: "text-rose-700",
    },
  };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-500">{title}</p>
          <p className={`mt-3 text-2xl font-semibold tracking-tight ${styles[variant].amount}`}>
            {amount}
          </p>
          <p className="mt-2 text-xs text-zinc-400">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${styles[variant].icon}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function TransactionRow({
  transaction,
  onView,
  onEdit,
  onDelete,
}: {
  transaction: Transaction;
  onView: (transaction: Transaction) => void;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}) {
  const isIncome = transaction.type === "income";

  return (
    <div className="group flex items-center gap-4 px-5 py-4 transition hover:bg-zinc-50">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
          isIncome
            ? "bg-emerald-50 text-emerald-600"
            : "bg-rose-50 text-rose-600"
        }`}
      >
        {isIncome ? (
          <ArrowDownLeft size={21} />
        ) : (
          <ArrowUpRight size={21} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onView(transaction)}
          className="block max-w-full truncate text-left text-sm font-semibold text-zinc-900 transition hover:text-emerald-700 hover:underline"
          title="View transaction details"
        >
          {transaction.title}
        </button>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
          <span>{transaction.category}</span>
          <span className="text-zinc-300">•</span>
          <span>
            {format(new Date(transaction.date), "dd MMM yyyy")}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <p
          className={`text-sm font-semibold tabular-nums ${
            isIncome ? "text-emerald-700" : "text-zinc-900"
          }`}
        >
          {isIncome ? "+" : "−"}
          {formatCurrency(transaction.amount)}
        </p>

        <div className="flex items-center gap-1 opacity-100 transition">
          <button
            type="button"
            onClick={() => onView(transaction)}
            aria-label={`View ${transaction.title}`}
            title="View details"
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-emerald-50 hover:text-emerald-700"
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            onClick={() => onEdit(transaction)}
            aria-label={`Edit ${transaction.title}`}
            title="Edit transaction"
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-200 hover:text-zinc-800"
          >
            <Pencil size={15} />
          </button>

          <button
            type="button"
            onClick={() => onDelete(transaction)}
            aria-label={`Delete ${transaction.title}`}
            title="Delete transaction"
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="divide-y divide-zinc-100">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="flex animate-pulse items-center gap-4 px-5 py-4">
          <div className="h-11 w-11 rounded-xl bg-zinc-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-36 rounded bg-zinc-100" />
            <div className="h-2.5 w-24 rounded bg-zinc-100" />
          </div>
          <div className="h-4 w-20 rounded bg-zinc-100" />
        </div>
      ))}
    </div>
  );
}

function TransactionDetailsModal({
  transaction,
  onClose,
  onEdit,
}: {
  transaction: Transaction;
  onClose: () => void;
  onEdit: (transaction: Transaction) => void;
}) {
  const isIncome = transaction.type === "income";

  function handleEdit() {
    onEdit(transaction);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-details-title"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-zinc-100 px-6 py-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Transaction details
            </p>
            <h2
              id="transaction-details-title"
              className="mt-1 wrap-break-word text-xl font-semibold text-zinc-900"
            >
              {transaction.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction details"
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className={`rounded-xl p-4 ${isIncome ? "bg-emerald-50" : "bg-rose-50"}`}>
            <p className="text-sm text-zinc-500">
              {isIncome ? "Income amount" : "Expense amount"}
            </p>
            <p className={`mt-1 text-2xl font-bold tabular-nums ${isIncome ? "text-emerald-700" : "text-rose-700"}`}>
              {isIncome ? "+" : "−"}{formatCurrency(transaction.amount)}
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">Type</dt>
              <dd className="mt-1 text-sm font-medium capitalize text-zinc-800">{transaction.type}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">Category</dt>
              <dd className="mt-1 text-sm font-medium text-zinc-800">{transaction.category}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">Transaction date</dt>
              <dd className="mt-1 text-sm font-medium text-zinc-800">
                {format(new Date(transaction.date), "dd MMMM yyyy")}
              </dd>
            </div>
            {transaction.createdAt && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">Recorded on</dt>
                <dd className="mt-1 text-sm font-medium text-zinc-800">
                  {format(new Date(transaction.createdAt), "dd MMMM yyyy")}
                </dd>
              </div>
            )}
          </dl>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Description</p>
            <p className="mt-1 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-zinc-700">
              {transaction.description?.trim() || "No description added."}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-zinc-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleEdit}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-800"
          >
            <Pencil size={15} />
            Edit transaction
          </button>
        </div>
      </section>
    </div>
  );
}

export default function TransactionsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { requestConfirmation, confirmDialog } = useConfirmDialog();

  const userId = user?.id;

  const [page, setPage] = useState(1);
  const limit = 10;

  const [typeFilter, setTypeFilter] = useState<
    "all" | TransactionType
  >("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [viewingTransaction, setViewingTransaction] =
    useState<Transaction | null>(null);
  const [isSaving, setIsSaving] = useState(false);


  const transactionsQuery = useQuery({
    queryKey: [
      "user",
      userId,
      "transactions",
      "list",
      { page, limit, typeFilter, categoryFilter, startDate, endDate, sort },
    ],
    queryFn: async () => {
      const params: Record<string, string | number> = {
        page,
        limit,
        sort,
      };

      if (typeFilter !== "all") params.type = typeFilter;
      if (categoryFilter !== "all") params.category = categoryFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = `${endDate}T23:59:59.999Z`;

      const response = await api.get<TransactionListResponse>(
        "/transactions",
        { params }
      );

      return response.data;
    },
    enabled: Boolean(userId),
    placeholderData: keepPreviousData,
  });

  const summaryQuery = useQuery({
    queryKey: ["user", userId, "transactions", "summary"],
    queryFn: async () => {
      const response = await api.get<TransactionSummaryResponse>(
        "/transactions/summary"
      );

      return response.data;
    },
    enabled: Boolean(userId),
  });

  const transactions =
    transactionsQuery.data?.data.transactions ?? [];

  const pagination: TransactionPagination =
    transactionsQuery.data?.data.pagination ?? {
      total: 0,
      page,
      limit,
      totalPages: 0,
    };

  const summary = summaryQuery.data?.data ?? defaultSummary;

  const isLoading = transactionsQuery.isPending;
  const isRefreshing =
    transactionsQuery.isFetching || summaryQuery.isFetching;

  const error =
    transactionsQuery.isError && !transactionsQuery.data
      ? getErrorMessage(
          transactionsQuery.error,
          "Unable to load transactions."
        )
      : "";

  async function handleRefresh() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "transactions"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "dashboard"],
      }),
    ]);
  }

  function openCreateModal() {
    setEditingTransaction(null);
    setIsModalOpen(true);
  }

  function openEditModal(transaction: Transaction) {
    setEditingTransaction(transaction);
    setIsModalOpen(true);
  }

  async function handleSave(data: TransactionPayload) {
    setIsSaving(true);

    try {
      if (editingTransaction) {
        await api.patch(
          `/transactions/${editingTransaction._id}`,
          data
        );
        toast.success("Transaction updated successfully.");
      } else {
        await api.post("/transactions", data);
        toast.success("Transaction added successfully.");
      }

      setIsModalOpen(false);
      setEditingTransaction(null);
      setPage(1);

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["user", userId, "transactions"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["user", userId, "dashboard"],
        }),
      ]);
    } catch (saveError: unknown) {
      toast.error(
        getErrorMessage(saveError, "Unable to save transaction.")
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleDelete(transaction: Transaction) {
    requestConfirmation({
      title: "Delete transaction?",
      message: `Delete "${transaction.title}"? This action cannot be undone.`,
      confirmLabel: "Delete transaction",
      onConfirm: async () => {
        try {
          await api.delete(`/transactions/${transaction._id}`);
          toast.success("Transaction deleted successfully.");
          if (transactions.length === 1 && page > 1) setPage((current) => current - 1);
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["user", userId, "transactions"] }),
            queryClient.invalidateQueries({ queryKey: ["user", userId, "dashboard"] }),
          ]);
        } catch (deleteError: unknown) {
          toast.error(getErrorMessage(deleteError, "Unable to delete transaction."));
        }
      },
    });
  }

  function clearFilters() {
  setTypeFilter("all");
  setCategoryFilter("all");
  setStartDate("");
  setEndDate("");
  setSort("newest");
  setPage(1);
}

  const hasActiveFilters =
    typeFilter !== "all" ||
    categoryFilter !== "all" ||
    startDate !== "" ||
    endDate !== "" ||
    sort !== "newest";

  const categoryOptions = useMemo(() => {
    const existingCategories = transactions.map(
      (transaction) => transaction.category
    );

    return Array.from(
      new Set([...commonCategories, ...existingCategories])
    ).sort((a, b) => a.localeCompare(b));
  }, [transactions]);

  const cashFlowIsPositive = summary.netCashFlow >= 0;

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeader
            eyebrow="Financial activity"
            title="Transactions"
            description="Keep track of where your money comes from and where it goes."
          />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={isRefreshing ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-800"
          >
            <Plus size={17} />
            Add transaction
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total income"
          amount={formatCurrency(summary.totalIncome)}
          subtitle="All recorded income"
          icon={TrendingUp}
          variant="income"
          />

        <SummaryCard
          title="Total expenses"
          amount={formatCurrency(summary.totalExpenses)}
          subtitle="All recorded expenses"
          icon={TrendingDown}
          variant="expense"
          />

        <SummaryCard
          title="Net cash flow"
          amount={formatCurrency(summary.netCashFlow)}
          subtitle={
              cashFlowIsPositive
              ? "Income exceeds expenses"
              : "Expenses exceed income"
          }
          icon={CircleDollarSign}
          variant="neutral"
          />

        <SummaryCard
          title="Transactions"
          amount={summary.transactionCount.toLocaleString("en-IN")}
          subtitle="Total recorded entries"
          icon={ReceiptText}
          variant="neutral"
        />
      </div>

      <MonthlySpendingReport />

      {/* Transaction list */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 px-5 py-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-semibold text-zinc-900">
              Transaction history
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              {pagination.total}{" "}
              {pagination.total === 1 ? "transaction" : "transactions"} found
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2">
              <Filter size={15} className="text-zinc-400" />
              <select
                value={typeFilter}
                onChange={(event) => {
                  setTypeFilter(event.target.value as "all" | TransactionType);
                  setPage(1);
                }}
                className="max-w-28 bg-transparent text-sm text-zinc-700 outline-none"
                aria-label="Filter by transaction type"
              >
                <option value="all">All types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
              className="max-w-36 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-700 outline-none focus:border-zinc-400"
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as SortOption);
                setPage(1);
              }}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-700 outline-none focus:border-zinc-400"
              aria-label="Sort transactions"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest amount</option>
              <option value="lowest">Lowest amount</option>
            </select>
          </div>
        </div>

        {/* Date filters */}
        <div className="flex flex-col gap-3 border-b border-zinc-100 bg-zinc-50/70 px-5 py-4 sm:flex-row sm:items-end">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
            <CalendarDays size={15} />
            Date range
          </div>

          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <label
                htmlFor="start-date"
                className="mb-1 block text-xs text-zinc-500"
              >
                From
              </label>
              <input
                id="start-date"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-400"
              />
            </div>

            <div className="flex-1">
              <label
                htmlFor="end-date"
                className="mb-1 block text-xs text-zinc-500"
              >
                To
              </label>
              <input
                id="end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => {
                  setEndDate(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-400"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg px-3 py-2 text-xs font-medium text-zinc-500 transition hover:bg-zinc-200 hover:text-zinc-900 sm:self-end"
            >
              <X size={14} />
              Clear filters
            </button>
          )}
        </div>

        {/* List heading */}
        <div className="hidden grid-cols-[minmax(0,1fr)_160px_150px] gap-4 border-b border-zinc-100 px-5 py-3 text-xs font-medium uppercase tracking-wider text-zinc-400 md:grid">
          <span>Transaction</span>
          <span>Date</span>
          <span className="text-right">Amount</span>
        </div>

        {/* List content */}
        {isLoading ? (
          <LoadingRows />
        ) : error ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <ReceiptText size={22} />
            </div>
            <p className="mt-4 text-sm font-semibold text-zinc-900">
              Couldn't load transactions
            </p>
            <p className="mt-1 text-sm text-zinc-500">{error}</p>
            <button
              type="button"
              onClick={() => void transactionsQuery.refetch()}
              className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
            >
              Try again
            </button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500">
              <ReceiptText size={25} />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-zinc-900">
              No transactions found
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-500">
              {hasActiveFilters
                ? "Try changing your filters or clearing them to see more transactions."
                : "Start tracking your finances by adding your first transaction."}
            </p>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 text-sm font-medium text-zinc-900 underline underline-offset-4"
              >
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-700"
              >
                <Plus size={16} />
                Add your first transaction
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {transactions.map((transaction) => (
              <TransactionRow
                key={transaction._id}
                transaction={transaction}
                onView={setViewingTransaction}
                onEdit={openEditModal}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {!isLoading && !error && pagination.totalPages > 0 && (
          <div className="flex flex-col gap-3 border-t border-zinc-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-zinc-500">
              Showing{" "}
              {Math.min(
                (pagination.page - 1) * pagination.limit + 1,
                pagination.total
              )}
              {"–"}
              {Math.min(
                pagination.page * pagination.limit,
                pagination.total
              )}{" "}
              of {pagination.total}
            </p>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                disabled={pagination.page <= 1}
               onClick={() => setPage((current) => current - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-600 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <span className="px-2 text-xs text-zinc-500">
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-600 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>

      {confirmDialog}

      {/* Transaction details */}
      {viewingTransaction && (
        <TransactionDetailsModal
          transaction={viewingTransaction}
          onClose={() => setViewingTransaction(null)}
          onEdit={openEditModal}
        />
      )}

      {/* Transaction form */}
      {isModalOpen && (
        <TransactionFormModal
          transaction={editingTransaction}
          onClose={() => {
            if (!isSaving) setIsModalOpen(false);
          }}
          onSubmit={handleSave}
          isSaving={isSaving}
        />
      )}
    </div>
  );
}