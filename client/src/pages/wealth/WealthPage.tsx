import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Banknote,
  Building2,
  Car,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Edit2,
  Landmark,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format } from "date-fns";
import toast from "react-hot-toast";
import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";
import HoldingFormModal from "../../components/wealth/HoldingFormModal";
import { useConfirmDialog } from "../../components/common/ConfirmDialog";
import { useAuth } from "../../context/AuthContext";
import type {
  Holding,
  HoldingPayload,
  HoldingType,
  HoldingsResponse,
  NetWorthHistoryResponse,
  SnapshotResponse,
  WealthOverviewResponse,
} from "../../types/wealth";

type HoldingTab = "all" | "asset" | "liability";

const PAGE_SIZE = 8;

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount);

const compactCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);

const categoryLabels: Record<string, string> = {
  cash: "Cash",
  bank_account: "Bank account",
  investment: "Investment",
  property: "Property",
  vehicle: "Vehicle",
  other_asset: "Other asset",
  loan: "Loan",
  credit_card: "Credit card",
  other_liability: "Other liability",
};

const categoryIcons: Record<string, typeof Wallet> = {
  cash: Banknote,
  bank_account: Landmark,
  investment: TrendingUp,
  property: Building2,
  vehicle: Car,
  other_asset: Wallet,
  loan: TrendingDown,
  credit_card: CreditCard,
  other_liability: ShieldCheck,
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = error.response;

    if (
      typeof response === "object" &&
      response !== null &&
      "data" in response
    ) {
      const data = response.data;

      if (
        typeof data === "object" &&
        data !== null &&
        "message" in data &&
        typeof data.message === "string"
      ) {
        return data.message;
      }
    }
  }

  return fallback;
};

export default function WealthPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { requestConfirmation, confirmDialog } = useConfirmDialog();
  const userId = user?.id;

  const [activeTab, setActiveTab] = useState<HoldingTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [isSaving, setIsSaving] = useState(false);
  const [isSnapshotting, setIsSnapshotting] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHolding, setEditingHolding] = useState<Holding | null>(null);
  const [newHoldingType, setNewHoldingType] =
    useState<HoldingType>("asset");

  const overviewQuery = useQuery({
    queryKey: ["user", userId, "wealth", "overview"],
    queryFn: async () => {
      const response = await api.get<WealthOverviewResponse>(
        "/wealth/overview"
      );

      return response.data.data.overview;
    },
    enabled: Boolean(userId),
  });

  const holdingsQuery = useQuery({
    queryKey: ["user", userId, "wealth", "holdings"],
    queryFn: async () => {
      const response = await api.get<HoldingsResponse>(
        "/wealth/holdings",
        {
          params: { page: 1, limit: 100 },
        }
      );

      return response.data.data.holdings;
    },
    enabled: Boolean(userId),
  });

  const historyQuery = useQuery({
    queryKey: ["user", userId, "wealth", "history"],
    queryFn: async () => {
      const response = await api.get<NetWorthHistoryResponse>(
        "/wealth/history",
        {
          params: { page: 1, limit: 100 },
        }
      );

      return response.data.data.snapshots;
    },
    enabled: Boolean(userId),
  });

  const overview = overviewQuery.data ?? null;
  const holdings = holdingsQuery.data ?? [];
  const snapshots = historyQuery.data ?? [];

  const isLoading =
    overviewQuery.isPending ||
    holdingsQuery.isPending ||
    historyQuery.isPending;

  const isRefreshing =
    overviewQuery.isFetching ||
    holdingsQuery.isFetching ||
    historyQuery.isFetching;

  const failedQuery = [
    overviewQuery,
    holdingsQuery,
    historyQuery,
  ].find((query) => query.isError && !query.data);

  const error = failedQuery
    ? getErrorMessage(
        failedQuery.error,
        "Unable to load your wealth information."
      )
    : "";

  async function invalidateWealthData() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "wealth"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "dashboard"],
      }),
    ]);
  }

  async function handleRefresh() {
    await invalidateWealthData();
  }

  const filteredHoldings = useMemo(() => {
    return holdings.filter((holding) => {
      const matchesTab =
        activeTab === "all" || holding.type === activeTab;

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        holding.name.toLowerCase().includes(query) ||
        (categoryLabels[holding.category] ?? holding.category)
          .toLowerCase()
          .includes(query) ||
        holding.description?.toLowerCase().includes(query);

      return matchesTab && matchesSearch;
    });
  }, [holdings, activeTab, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredHoldings.length / PAGE_SIZE)
  );

  const paginatedHoldings = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredHoldings.slice(start, start + PAGE_SIZE);
  }, [filteredHoldings, page]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const categoryBreakdown = useMemo(() => {
    const assetGroups = new Map<string, number>();
    const liabilityGroups = new Map<string, number>();

    holdings.forEach((holding) => {
      const groups =
        holding.type === "asset" ? assetGroups : liabilityGroups;

      groups.set(
        holding.category,
        (groups.get(holding.category) ?? 0) + holding.value
      );
    });

    return {
      assets: Array.from(assetGroups.entries()).sort(
        (a, b) => b[1] - a[1]
      ),
      liabilities: Array.from(liabilityGroups.entries()).sort(
        (a, b) => b[1] - a[1]
      ),
    };
  }, [holdings]);

  const chartData = useMemo(() => {
    return [...snapshots]
      .sort(
        (a, b) =>
          new Date(a.snapshotDate).getTime() -
          new Date(b.snapshotDate).getTime()
      )
      .map((snapshot) => ({
        date: format(new Date(snapshot.snapshotDate), "dd MMM yy"),
        netWorth: snapshot.netWorth,
        assets: snapshot.totalAssets,
        liabilities: snapshot.totalLiabilities,
      }));
  }, [snapshots]);

  const tabs: { id: HoldingTab; label: string; count: number }[] = [
    { id: "all", label: "All holdings", count: holdings.length },
    {
      id: "asset",
      label: "Assets",
      count: holdings.filter((holding) => holding.type === "asset").length,
    },
    {
      id: "liability",
      label: "Liabilities",
      count: holdings.filter((holding) => holding.type === "liability")
        .length,
    },
  ];

  const openCreateModal = (type: HoldingType) => {
    setEditingHolding(null);
    setNewHoldingType(type);
    setIsModalOpen(true);
  };

  const openEditModal = (holding: Holding) => {
    setEditingHolding(holding);
    setNewHoldingType(holding.type);
    setIsModalOpen(true);
  };

  const handleSaveHolding = async (payload: HoldingPayload) => {
    setIsSaving(true);

    try {
      if (editingHolding) {
        await api.patch(
          `/wealth/holdings/${editingHolding._id}`,
          payload
        );

        toast.success("Holding updated successfully");
      } else {
        await api.post("/wealth/holdings", payload);

        toast.success("Holding added successfully");
      }

      setIsModalOpen(false);
      setEditingHolding(null);

      await invalidateWealthData();
    } catch (requestError) {
      toast.error(
        getErrorMessage(
          requestError,
          editingHolding
            ? "Could not update holding."
            : "Could not create holding."
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteHolding = (holding: Holding) => {
    requestConfirmation({
      title: "Delete holding?",
      message: `Delete "${holding.name}" from your wealth portfolio?`,
      confirmLabel: "Delete holding",
      onConfirm: async () => {
        try {
          await api.delete(`/wealth/holdings/${holding._id}`);
          toast.success("Holding deleted");
          await invalidateWealthData();
        } catch (requestError) {
          toast.error(getErrorMessage(requestError, "Could not delete holding."));
        }
      },
    });
  };

  const handleCreateSnapshot = async () => {
    setIsSnapshotting(true);

    try {
      await api.post<SnapshotResponse>("/wealth/history");

      toast.success("Net-worth snapshot recorded");

      await queryClient.invalidateQueries({
        queryKey: ["user", userId, "wealth", "history"],
      });
    } catch (requestError) {
      toast.error(
        getErrorMessage(
          requestError,
          "Could not record net-worth snapshot."
        )
      );
    } finally {
      setIsSnapshotting(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeader
            eyebrow="Your financial picture"
            title="My Wealth"
            description="Understand what you own, what you owe, and what you're worth."
          />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isRefreshing}
            className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={isRefreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleCreateSnapshot()}
            disabled={isSnapshotting || isLoading || !overview}
            className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-sm font-medium text-violet-700 transition hover:bg-violet-100 disabled:opacity-50"
          >
            <ShieldCheck size={16} />
            {isSnapshotting ? "Recording..." : "Take snapshot"}
          </button>
          <button
            type="button"
            onClick={() => openCreateModal("asset")}
            className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-800"
          >
            <Plus size={17} />
            Add holding
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="font-medium text-red-800">
            Couldn't load your wealth information
          </p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Overview cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <WealthStatCard
              label="Net worth"
              value={overview ? currency(overview.netWorth) : "—"}
              detail="Assets minus liabilities"
              icon={<Wallet size={20} />}
              iconClass="bg-violet-50 text-violet-600"
              loading={isLoading}
              featured
            />
            <WealthStatCard
              label="Total assets"
              value={overview ? currency(overview.totalAssets) : "—"}
              detail="Everything you own"
              icon={<TrendingUp size={20} />}
              iconClass="bg-emerald-50 text-emerald-600"
              loading={isLoading}
            />
            <WealthStatCard
              label="Total liabilities"
              value={overview ? currency(overview.totalLiabilities) : "—"}
              detail="Everything you owe"
              icon={<TrendingDown size={20} />}
              iconClass="bg-red-50 text-red-600"
              loading={isLoading}
            />
          </div>

          {/* Net worth chart */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold text-zinc-900">
                  Net worth history
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Recorded net-worth snapshots over time. This chart is not live.
                </p>
              </div>
              <span className="text-xs text-zinc-400">
                {snapshots.length} recorded{" "}
                {snapshots.length === 1 ? "snapshot" : "snapshots"}
              </span>
            </div>

            {isLoading ? (
              <div className="mt-6 h-72 animate-pulse rounded-xl bg-zinc-100" />
            ) : chartData.length === 0 ? (
              <div className="flex h-72 flex-col items-center justify-center text-center">
                <div className="mb-3 rounded-2xl bg-violet-50 p-3 text-violet-600">
                  <TrendingUp size={24} />
                </div>
                <p className="font-medium text-zinc-800">
                  No wealth history yet
                </p>
                <p className="mt-1 max-w-sm text-sm text-zinc-500">
                  Record your first snapshot to start tracking how your net
                  worth changes over time.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCreateSnapshot()}
                  disabled={isSnapshotting || !overview}
                  className="mt-4 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  {isSnapshotting ? "Recording..." : "Record first snapshot"}
                </button>
              </div>
            ) : (
              <div className="mt-6 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="netWorthGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#7c3aed"
                          stopOpacity={0.2}
                        />
                        <stop
                          offset="95%"
                          stopColor="#7c3aed"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e4e4e7"
                    />
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#71717a", fontSize: 12 }}
                      minTickGap={25}
                    />
                    <YAxis
                      tickFormatter={(value: number) =>
                        compactCurrency(value)
                      }
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#71717a", fontSize: 11 }}
                      width={85}
                    />
                    <Tooltip
                      formatter={(value) => [
                        currency(Number(value)),
                        "Net worth",
                      ]}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e4e4e7",
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="netWorth"
                      stroke="#7c3aed"
                      strokeWidth={2.5}
                      fill="url(#netWorthGradient)"
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Category breakdown */}
          <div className="grid gap-5 lg:grid-cols-2">
            <BreakdownCard
              title="Asset allocation"
              subtitle="Where your wealth is held"
              items={categoryBreakdown.assets}
              total={overview?.totalAssets ?? 0}
              type="asset"
              loading={isLoading}
            />
            <BreakdownCard
              title="Liability breakdown"
              subtitle="How your obligations are distributed"
              items={categoryBreakdown.liabilities}
              total={overview?.totalLiabilities ?? 0}
              type="liability"
              loading={isLoading}
            />
          </div>

          {/* Holdings list */}
          <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold text-zinc-900">Your holdings</h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Manage the assets and liabilities in your portfolio.
                </p>
              </div>
              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search holdings..."
                  className="w-full rounded-xl border border-zinc-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>
            </div>

            <div className="flex gap-1 overflow-x-auto border-b border-zinc-100 px-5 pt-3">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPage(1);
                  }}
                  className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition ${
                    activeTab === tab.id
                      ? "border-violet-600 text-violet-700"
                      : "border-transparent text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      activeTab === tab.id
                        ? "bg-violet-50 text-violet-700"
                        : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="p-5">
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((item) => (
                    <div
                      key={item}
                      className="h-20 animate-pulse rounded-xl bg-zinc-100"
                    />
                  ))}
                </div>
              ) : paginatedHoldings.length === 0 ? (
                <div className="py-14 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                    <Landmark size={23} />
                  </div>
                  <p className="font-medium text-zinc-800">
                    {searchQuery
                      ? "No matching holdings"
                      : activeTab === "all"
                        ? "Your portfolio is empty"
                        : `No ${activeTab}s added yet`}
                  </p>
                  <p className="mt-1 text-sm text-zinc-500">
                    {searchQuery
                      ? "Try a different search term."
                      : "Add your first holding to start tracking your wealth."}
                  </p>
                  {!searchQuery && (
                    <button
                      type="button"
                      onClick={() =>
                        openCreateModal(
                          activeTab === "liability" ? "liability" : "asset"
                        )
                      }
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700"
                    >
                      <Plus size={16} />
                      Add holding
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {paginatedHoldings.map((holding) => (
                      <HoldingRow
                        key={holding._id}
                        holding={holding}
                        onEdit={() => openEditModal(holding)}
                        onDelete={() => void handleDeleteHolding(holding)}
                      />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-zinc-100 pt-5 sm:flex-row">
                      <p className="text-sm text-zinc-500">
                        Showing {(page - 1) * PAGE_SIZE + 1}–
                        {Math.min(
                          page * PAGE_SIZE,
                          filteredHoldings.length
                        )}{" "}
                        of {filteredHoldings.length} holdings
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={page === 1}
                          onClick={() =>
                            setPage((current) => current - 1)
                          }
                          className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                          aria-label="Previous page"
                        >
                          <ChevronLeft size={18} />
                        </button>
                        <span className="px-2 text-sm text-zinc-600">
                          {page} / {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={page === totalPages}
                          onClick={() =>
                            setPage((current) => current + 1)
                          }
                          className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                          aria-label="Next page"
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </>
      )}

      {confirmDialog}

      {isModalOpen && (
        <HoldingFormModal
          holding={editingHolding}
          initialType={newHoldingType}
          onClose={() => {
            if (!isSaving) {
              setIsModalOpen(false);
              setEditingHolding(null);
            }
          }}
          onSubmit={handleSaveHolding}
          isSaving={isSaving}
        />
      )}
    </div>
  );
}

interface WealthStatCardProps {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
  iconClass: string;
  loading: boolean;
  featured?: boolean;
}

function WealthStatCard({
  label,
  value,
  detail,
  icon,
  iconClass,
  loading,
  featured = false,
}: WealthStatCardProps) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm ${
        featured
          ? "border-violet-200 bg-violet-50/50"
          : "border-zinc-200 bg-white"
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-500">{label}</p>
        <div className={`rounded-xl p-2.5 ${iconClass}`}>{icon}</div>
      </div>
      {loading ? (
        <div className="mt-4 h-8 w-36 animate-pulse rounded-lg bg-zinc-200" />
      ) : (
        <p className="mt-4 wrap-break-words text-2xl font-bold tracking-tight text-zinc-900">
          {value}
        </p>
      )}
      <p className="mt-1 text-xs text-zinc-500">{detail}</p>
    </div>
  );
}

interface BreakdownCardProps {
  title: string;
  subtitle: string;
  items: [string, number][];
  total: number;
  type: HoldingType;
  loading: boolean;
}

function BreakdownCard({
  title,
  subtitle,
  items,
  total,
  type,
  loading,
}: BreakdownCardProps) {
  const isAsset = type === "asset";

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-zinc-900">{title}</h2>
          <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>
        </div>
        <div
          className={`rounded-xl p-2.5 ${
            isAsset
              ? "bg-emerald-50 text-emerald-600"
              : "bg-red-50 text-red-600"
          }`}
        >
          {isAsset ? <TrendingUp size={19} /> : <TrendingDown size={19} />}
        </div>
      </div>

      {loading ? (
        <div className="mt-5 space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-10 animate-pulse rounded-lg bg-zinc-100"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="py-10 text-center text-sm text-zinc-500">
          Nothing to break down yet.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {items.map(([category, amount]) => {
            const Icon = categoryIcons[category] ?? Wallet;
            const percentage = total > 0 ? (amount / total) * 100 : 0;

            return (
              <div key={category}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <Icon
                      size={16}
                      className={
                        isAsset ? "text-emerald-600" : "text-red-500"
                      }
                    />
                    <span className="truncate text-sm font-medium text-zinc-700">
                      {categoryLabels[category] ?? category}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-sm font-semibold text-zinc-900">
                      {currency(amount)}
                    </span>
                    <span className="ml-2 text-xs text-zinc-400">
                      {percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className={`h-full rounded-full ${
                      isAsset ? "bg-emerald-500" : "bg-red-400"
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

interface HoldingRowProps {
  holding: Holding;
  onEdit: () => void;
  onDelete: () => void;
}

function HoldingRow({ holding, onEdit, onDelete }: HoldingRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const Icon = categoryIcons[holding.category] ?? Wallet;
  const isAsset = holding.type === "asset";

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 p-4 transition hover:border-zinc-200 hover:bg-zinc-50/50">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`shrink-0 rounded-xl p-2.5 ${
            isAsset
              ? "bg-emerald-50 text-emerald-600"
              : "bg-red-50 text-red-600"
          }`}
        >
          <Icon size={19} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-zinc-900">
            {holding.name}
          </p>
          <p className="mt-1 truncate text-xs text-zinc-500">
            {categoryLabels[holding.category]}
            {holding.description ? ` · ${holding.description}` : ""}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="text-right">
          <p
            className={`text-sm font-semibold ${
              isAsset ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {isAsset ? "+" : "−"}
            {currency(holding.value)}
          </p>
          <p className="mt-1 text-xs capitalize text-zinc-400">
            {holding.type}
          </p>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
            aria-label="Holding actions"
          >
            <MoreHorizontal size={19} />
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => setMenuOpen(false)}
                aria-label="Close holding menu"
              />
              <div className="absolute right-0 top-9 z-20 w-36 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100"
                >
                  <Edit2 size={14} />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}