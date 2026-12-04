
import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  UserRound,
  ShieldCheck,
  Mail,
  CalendarDays,
  Wallet,
  LockKeyhole,
  Save,
  LoaderCircle,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import toast from "react-hot-toast";
import { format } from "date-fns";
import type { AxiosError } from "axios";

import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

interface ProfileData {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  isActive: boolean;
  profile: {
    currency: "INR";
    monthlyIncome: number;
  };
  createdAt?: string;
}

interface ProfileResponse {
  success: boolean;
  message?: string;
  data: ProfileData;
}

interface MessageResponse {
  success: boolean;
  message: string;
}

interface ApiError {
  message?: string;
}

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const queryClient = useQueryClient();

  const profileQueryKey = ["user", user?.id, "profile"] as const;

  const profileQuery = useQuery({
    queryKey: profileQueryKey,
    queryFn: async () => {
      const response = await api.get<ProfileResponse>("/profile");
      return response.data.data;
    },
    enabled: Boolean(user?.id),
    staleTime: 5 * 60 * 1000,
  });

  const profile = profileQuery.data ?? null;
  const isLoading = profileQuery.isLoading;

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [name, setName] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (!profile) return;

    setName(profile.name);
    setMonthlyIncome(String(profile.profile.monthlyIncome ?? 0));
  }, [profile]);

  const handleProfileUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const income = Number(monthlyIncome);

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      toast.error("Name must be between 2 and 50 characters");
      return;
    }

    if (
      !monthlyIncome.trim() ||
      !Number.isFinite(income) ||
      income < 0 ||
      Math.round(income * 100) !== income * 100
    ) {
      toast.error("Enter a valid monthly income with up to 2 decimal places");
      return;
    }

    setIsSavingProfile(true);

    try {
      const response = await api.patch<ProfileResponse>("/profile", {
        name: trimmedName,
        monthlyIncome: income,
      });

      const updatedProfile = response.data.data;

      queryClient.setQueryData(profileQueryKey, updatedProfile);

      setName(updatedProfile.name);
      setMonthlyIncome(String(updatedProfile.profile.monthlyIncome));

      updateUser({
        name: updatedProfile.name,
        profile: {
          currency: "INR",
          monthlyIncome: updatedProfile.profile.monthlyIncome,
        },
      });

      toast.success(
        response.data.message || "Profile updated successfully"
      );
    } catch (error) {
      const axiosError = error as AxiosError<ApiError>;

      toast.error(
        axiosError.response?.data?.message ||
          "Failed to update your profile"
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordChange = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all password fields");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("New password must contain at least 8 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    if (currentPassword === newPassword) {
      toast.error("New password must differ from current password");
      return;
    }

    setIsChangingPassword(true);

    try {
      const response = await api.patch<MessageResponse>(
        "/profile/password",
        {
          currentPassword,
          newPassword,
        }
      );

      toast.success(
        response.data.message || "Password changed successfully"
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      const axiosError = error as AxiosError<ApiError>;

      toast.error(
        axiosError.response?.data?.message ||
          "Failed to change password"
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  const initials = (profile?.name || user?.name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const inputClass =
    "w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  const labelClass =
    "mb-2 block text-sm font-medium text-zinc-700";

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!profile) {
  return (
    <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
      <p className="font-medium text-red-700">
        Unable to load your profile.
      </p>

      <p className="mt-1 text-sm text-red-600">
        {profileQuery.isError
          ? "There was a problem fetching your account details."
          : "Your profile is not available."}
      </p>

      <button
        type="button"
        onClick={() => void profileQuery.refetch()}
        disabled={profileQuery.isFetching}
        className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
      >
        {profileQuery.isFetching ? "Retrying..." : "Try again"}
      </button>
    </div>
  );
}

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <PageHeader
        eyebrow="Account"
        title="Profile & Settings"
        description="Manage your personal information and account security."
      />

      {/* Profile overview */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="h-12 bg-linear-to from-indigo-600 via-indigo-500 to-violet-500" />

        <div className="px-6 pb-6">
          <div className="-mt-9 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-indigo-100 text-2xl font-bold text-indigo-700 shadow-sm">
                {initials}
              </div>

              <div className="pb-1">
                <h2 className="text-lg font-bold text-zinc-900">
                  {profile.name}
                </h2>
                <p className="text-sm text-zinc-500">
                  {profile.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pb-1">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  profile.role === "admin"
                    ? "bg-violet-100 text-violet-700"
                    : "bg-indigo-50 text-indigo-700"
                }`}
              >
                {profile.role === "admin" ? "Administrator" : "Member"}
              </span>

              <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {profile.isActive ? "Active" : "Inactive"}
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-4 border-t border-zinc-100 pt-5 sm:grid-cols-2">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-zinc-100 p-2.5 text-zinc-600">
                <Mail size={18} />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Email address</p>
                <p className="text-sm font-medium text-zinc-800">
                  {profile.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-zinc-100 p-2.5 text-zinc-600">
                <CalendarDays size={18} />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Member since</p>
                <p className="text-sm font-medium text-zinc-800">
                  {profile.createdAt
                    ? format(new Date(profile.createdAt), "dd MMMM yyyy")
                    : "Not available"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Personal information */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
            <UserRound size={20} />
          </div>
          <div>
            <h2 className="font-semibold text-zinc-900">
              Personal Information
            </h2>
            <p className="text-sm text-zinc-500">
              Update your profile details and financial preferences.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileUpdate} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className={labelClass}>
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                minLength={2}
                maxLength={50}
                required
                className={inputClass}
                placeholder="Your full name"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className={labelClass}>
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={profile.email}
                disabled
                className={`${inputClass} cursor-not-allowed bg-zinc-50 text-zinc-400`}
              />
              <p className="mt-1.5 text-xs text-zinc-400">
                Email address cannot be changed.
              </p>
            </div>

            <div>
              <label htmlFor="monthly-income" className={labelClass}>
                Monthly income
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-zinc-500">
                  ₹
                </span>
                <input
                  id="monthly-income"
                  type="number"
                  min="0"
                  step="0.01"
                  value={monthlyIncome}
                  onChange={(event) =>
                    setMonthlyIncome(event.target.value)
                  }
                  required
                  className={`${inputClass} pl-9`}
                  placeholder="50000"
                />
              </div>
              <p className="mt-1.5 text-xs text-zinc-400">
                Used for your personal financial overview.
              </p>
            </div>

            <div>
              <label htmlFor="profile-currency" className={labelClass}>
                Currency
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
                <Wallet size={17} />
                Indian Rupee (INR ₹)
                <span className="ml-auto text-xs text-zinc-400">
                  Fixed
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-zinc-100 pt-5">
            <button
              type="submit"
              disabled={isSavingProfile}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSavingProfile ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {isSavingProfile ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </section>

      {/* Security */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h2 className="font-semibold text-zinc-900">
              Account Security
            </h2>
            <p className="text-sm text-zinc-500">
              Keep your account secure by updating your password.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="current-password" className={labelClass}>
                Current password
              </label>
              <div className="relative">
                <LockKeyhole
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  id="current-password"
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(event) =>
                    setCurrentPassword(event.target.value)
                  }
                  autoComplete="current-password"
                  className={`${inputClass} pl-11 pr-12`}
                  placeholder="Enter your current password"
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowCurrentPassword((visible) => !visible)
                  }
                  aria-label={
                    showCurrentPassword
                      ? "Hide current password"
                      : "Show current password"
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                >
                  {showCurrentPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="new-password" className={labelClass}>
                New password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(event) =>
                    setNewPassword(event.target.value)
                  }
                  autoComplete="new-password"
                  className={`${inputClass} pr-12`}
                  placeholder="At least 8 characters"
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowNewPassword((visible) => !visible)
                  }
                  aria-label={
                    showNewPassword
                      ? "Hide new password"
                      : "Show new password"
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                >
                  {showNewPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-zinc-400">
                Use at least 8 characters.
              </p>
            </div>

            <div>
              <label htmlFor="confirm-password" className={labelClass}>
                Confirm new password
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  autoComplete="new-password"
                  className={`${inputClass} pr-12`}
                  placeholder="Re-enter your new password"
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword((visible) => !visible)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirmation password"
                      : "Show confirmation password"
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
              {confirmPassword &&
                newPassword !== confirmPassword && (
                  <p className="mt-1.5 text-xs text-red-500">
                    Passwords do not match.
                  </p>
                )}
              {confirmPassword &&
                newPassword === confirmPassword && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600">
                    <CheckCircle2 size={13} />
                    Passwords match.
                  </p>
                )}
            </div>
          </div>

          <div className="flex justify-end border-t border-zinc-100 pt-5">
            <button
              type="submit"
              disabled={isChangingPassword}
              className="flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isChangingPassword ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <LockKeyhole size={17} />
              )}
              {isChangingPassword
                ? "Updating..."
                : "Change password"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
