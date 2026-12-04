
import { useState } from "react";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  UserCheck,
  UserX,
  X,
  LoaderCircle,
  Users,
  Wallet,
  Target,
  MessageSquare,
  Activity,
} from "lucide-react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import type { AxiosError } from "axios";

import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

import type {
  AdminUser,
  AdminUserDetailsResponse,
  AdminUserListResponse,
  AdminUserStatusResponse,
} from "../../types/admin";

interface ApiError {
  message?: string;
}

const roleLabel = (role: AdminUser["role"]) =>
  role === "admin" ? "Administrator" : "Member";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [isActive, setIsActive] = useState("");
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  // Fetch users with the current search and filter settings.
  const usersQueryKey = [
    "user",
    currentUser?.id,
    "admin",
    "users",
    {
      search: search.trim(),
      role,
      isActive,
      page,
      limit: 10,
    },
  ] as const;

  const usersQuery = useQuery({
    queryKey: usersQueryKey,
    queryFn: async () => {
      const response = await api.get<AdminUserListResponse>(
        "/admin/users",
        {
          params: {
            search: search.trim() || undefined,
            role: role || undefined,
            isActive: isActive || undefined,
            page,
            limit: 10,
          },
        }
      );

      return response.data;
    },
    enabled: Boolean(currentUser?.id),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });

  const users = usersQuery.data?.data ?? [];
  const totalUsers = usersQuery.data?.pagination.total ?? 0;
  const totalPages = Math.max(
    1,
    usersQuery.data?.pagination.totalPages ?? 1
  );

  // Fetch details only when an admin selects a user.
  const userDetailsQuery = useQuery({
    queryKey: [
      "user",
      currentUser?.id,
      "admin",
      "users",
      selectedUser?._id,
      "details",
    ],
    queryFn: async () => {
      const response = await api.get<AdminUserDetailsResponse>(
        `/admin/users/${selectedUser!._id}`
      );

      return response.data.data;
    },
    enabled: Boolean(currentUser?.id && selectedUser?._id),
    staleTime: 60 * 1000,
  });

  const activity = userDetailsQuery.data?.activity ?? null;

  const handleStatusChange = async (target: AdminUser) => {
    const nextStatus = !target.isActive;

    if (target._id === currentUser?.id && !nextStatus) {
      toast.error("You cannot deactivate your own account");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${target.name}'s account?`
    );

    if (!confirmed) return;

    setUpdatingId(target._id);

    try {
      const response = await api.patch<AdminUserStatusResponse>(
        `/admin/users/${target._id}/status`,
        { isActive: nextStatus }
      );

      const updatedUser = response.data.data;

      // Keep the selected user's details in sync.
      setSelectedUser((current) =>
        current?._id === updatedUser._id ? updatedUser : current
      );

      // Refresh the affected admin queries.
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["user", currentUser?.id, "admin", "users"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["user", currentUser?.id, "admin", "overview"],
        }),
      ]);

      toast.success(response.data.message);
    } catch (error) {
      const axiosError = error as AxiosError<ApiError>;

      toast.error(
        axiosError.response?.data?.message ||
          "Failed to update account status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const inputClass =
    "rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeader
          eyebrow="Administration"
          title="User Management"
          description="View user accounts and manage account access."
        />

        <button
          onClick={() => void usersQuery.refetch()}
          disabled={usersQuery.isFetching}
          className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={usersQuery.isFetching ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Matching users</p>
          <p className="mt-2 text-3xl font-bold text-zinc-900">
            {totalUsers.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Current page</p>
          <p className="mt-2 text-3xl font-bold text-zinc-900">
            {page}{" "}
            <span className="text-lg font-medium text-zinc-400">
              / {totalPages}
            </span>
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email..."
              className={`${inputClass} w-full pl-10`}
            />
          </div>

          <select
            value={role}
            onChange={(event) => {
              setRole(event.target.value);
              setPage(1);
            }}
            className={inputClass}
            aria-label="Filter by role"
          >
            <option value="">All roles</option>
            <option value="user">Members</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            value={isActive}
            onChange={(event) => {
              setIsActive(event.target.value);
              setPage(1);
            }}
            className={inputClass}
            aria-label="Filter by account status"
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-100 px-5 py-4">
          <h2 className="font-semibold text-zinc-900">
            Platform Users
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Select a user to inspect their account activity.
          </p>
        </div>

        {usersQuery.isLoading ? (
          <div className="flex min-h-64 items-center justify-center">
            <LoaderCircle className="h-7 w-7 animate-spin text-indigo-600" />
          </div>
        ) : usersQuery.isError ? (
          <div className="px-5 py-16 text-center">
            <p className="font-medium text-red-600">
              Unable to load users
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Something went wrong while fetching platform users.
            </p>
            <button
              onClick={() => void usersQuery.refetch()}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Try again
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Users className="mx-auto mb-3 text-zinc-300" size={32} />
            <p className="font-medium text-zinc-700">No users found</p>
            <p className="mt-1 text-sm text-zinc-400">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-190 text-left">
                <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">User</th>
                    <th className="px-5 py-3 font-medium">Role</th>
                    <th className="px-5 py-3 font-medium">Joined</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-100">
                  {users.map((item) => {
                    const isSelf = item._id === currentUser?.id;
                    const isUpdating = updatingId === item._id;

                    return (
                      <tr
                        key={item._id}
                        className="hover:bg-zinc-50/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
                              {item.name
                                .split(" ")
                                .map((part) => part[0])
                                .slice(0, 2)
                                .join("")
                                .toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-zinc-800">
                                {item.name}
                                {isSelf && (
                                  <span className="ml-2 text-xs font-normal text-indigo-500">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="mt-0.5 text-xs text-zinc-400">
                                {item.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              item.role === "admin"
                                ? "bg-violet-50 text-violet-700"
                                : "bg-zinc-100 text-zinc-600"
                            }`}
                          >
                            {roleLabel(item.role)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-zinc-500">
                          {format(
                            new Date(item.createdAt),
                            "dd MMM yyyy"
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              item.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {item.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setSelectedUser(item)}
                              title="View user details"
                              className="rounded-lg border border-zinc-200 p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                            >
                              <Eye size={16} />
                            </button>

                            <button
                              onClick={() => void handleStatusChange(item)}
                              disabled={isUpdating || (isSelf && item.isActive)}
                              title={
                                isSelf
                                  ? "You cannot deactivate your own account"
                                  : item.isActive
                                    ? "Deactivate account"
                                    : "Activate account"
                              }
                              className={`rounded-lg border p-2 disabled:cursor-not-allowed disabled:opacity-40 ${
                                item.isActive
                                  ? "border-red-100 text-red-600 hover:bg-red-50"
                                  : "border-emerald-100 text-emerald-600 hover:bg-emerald-50"
                              }`}
                            >
                              {isUpdating ? (
                                <LoaderCircle
                                  size={16}
                                  className="animate-spin"
                                />
                              ) : item.isActive ? (
                                <UserX size={16} />
                              ) : (
                                <UserCheck size={16} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-zinc-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-zinc-500">
                Showing {users.length} of {totalUsers} users
              </p>

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  disabled={page <= 1}
                  className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={17} />
                </button>

                <span className="px-2 text-sm text-zinc-600">
                  Page {page} of {totalPages}
                </span>

                <button
                  onClick={() =>
                    setPage((current) =>
                      Math.min(totalPages, current + 1)
                    )
                  }
                  disabled={page >= totalPages}
                  className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* User details modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedUser(null);
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-100 p-5">
              <div>
                <h2 className="font-semibold text-zinc-900">
                  User Details
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Account information and activity.
                </p>
              </div>
              <button
                onClick={() => setSelectedUser(null)}
                className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100"
                aria-label="Close details"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 font-bold text-indigo-700">
                  {selectedUser.name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-zinc-900">
                    {selectedUser.name}
                  </p>
                  <p className="text-sm text-zinc-500">
                    {selectedUser.email}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-zinc-50 p-3">
                  <p className="text-xs text-zinc-400">Role</p>
                  <p className="mt-1 text-sm font-semibold text-zinc-800">
                    {roleLabel(selectedUser.role)}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 p-3">
                  <p className="text-xs text-zinc-400">Account status</p>
                  <p className="mt-1 text-sm font-semibold text-zinc-800">
                    {selectedUser.isActive ? "Active" : "Inactive"}
                  </p>
                </div>
                <div className="col-span-2 rounded-xl bg-zinc-50 p-3">
                  <p className="text-xs text-zinc-400">Joined</p>
                  <p className="mt-1 text-sm font-semibold text-zinc-800">
                    {format(
                      new Date(selectedUser.createdAt),
                      "dd MMMM yyyy"
                    )}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-zinc-800">
                  Platform Activity
                </h3>

                {userDetailsQuery.isLoading ? (
                  <div className="flex justify-center py-8">
                    <LoaderCircle className="animate-spin text-indigo-600" />
                  </div>
                ) : userDetailsQuery.isError ? (
                  <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                    Unable to load activity details.
                  </p>
                ) : activity ? (
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        label: "Transactions",
                        value: activity.transactions,
                        icon: Wallet,
                      },
                      {
                        label: "Habits",
                        value: activity.habits,
                        icon: Activity,
                      },
                      {
                        label: "Savings Goals",
                        value: activity.goals,
                        icon: Target,
                      },
                      {
                        label: "Feedback",
                        value: activity.feedback,
                        icon: MessageSquare,
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.label}
                          className="flex items-center gap-3 rounded-xl border border-zinc-100 p-3"
                        >
                          <Icon size={18} className="text-indigo-500" />
                          <div>
                            <p className="text-lg font-bold text-zinc-900">
                              {item.value}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {item.label}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-500">
                    Activity details are unavailable.
                  </p>
                )}
              </div>

              {selectedUser._id !== currentUser?.id && (
                <button
                  onClick={() => void handleStatusChange(selectedUser)}
                  disabled={updatingId === selectedUser._id}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-60 ${
                    selectedUser.isActive
                      ? "bg-red-50 text-red-700 hover:bg-red-100"
                      : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  }`}
                >
                  {updatingId === selectedUser._id ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : selectedUser.isActive ? (
                    <UserX size={17} />
                  ) : (
                    <UserCheck size={17} />
                  )}
                  {selectedUser.isActive
                    ? "Deactivate Account"
                    : "Activate Account"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
