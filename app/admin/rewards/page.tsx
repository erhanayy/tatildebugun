import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AppHeader } from "@/components/navigation/app-header";
import { AdminRewardsView } from "@/components/admin/admin-rewards-view";
import { getAdminRewardsOverviewAction } from "@/lib/actions/rewards-wallet";

export const dynamic = "force-dynamic";

export default async function AdminRewardsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;

  if (!session?.user || role !== "admin") {
    redirect("/dashboard");
  }

  const overview = await getAdminRewardsOverviewAction();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <AppHeader user={session.user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <AdminRewardsView initialData={overview} />
      </main>
    </div>
  );
}

