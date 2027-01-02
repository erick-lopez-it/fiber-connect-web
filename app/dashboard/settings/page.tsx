"use client";

import dynamic from "next/dynamic";
import { SettingsView } from "@/features/settings/components/settings-view";
import { DashboardSectionSkeleton } from "@/shared/ui/dashboard-skeletons";

const ProfileContent = dynamic(
  () =>
    import("@/features/profile/components/profile-view").then(
      (m) => m.ProfileContent,
    ),
  { ssr: false, loading: () => <DashboardSectionSkeleton /> },
);

const UsersContent = dynamic(
  () =>
    import("@/features/users/components/users-manager").then(
      (m) => m.UsersContent,
    ),
  { ssr: false, loading: () => <DashboardSectionSkeleton /> },
);

const DataExportTab = dynamic(
  () =>
    import("@/app/dashboard/settings/_components/data-export-tab").then(
      (m) => m.DataExportTab,
    ),
  { ssr: false, loading: () => <DashboardSectionSkeleton /> },
);

export default function SettingsPage() {
  return (
    <SettingsView
      profileSlot={<ProfileContent />}
      usersSlot={<UsersContent />}
      dataSlot={<DataExportTab />}
    />
  );
}
