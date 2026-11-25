import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AppHeader } from "@/components/navigation/app-header";
import { AdminPartnersView } from "@/components/admin/admin-partners-view";
import { getAdminPartnersOverviewAction } from "@/lib/actions/partners";

export const dynamic = "force-dynamic";

export default async function AdminPartnersPage() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;

  if (!session?.user || role !== "admin") {
    redirect("/dashboard");
  }

  const overview = await getAdminPartnersOverviewAction();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <AppHeader user={session.user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <AdminPartnersView initialData={overview} />
      </main>
    </div>
  );
}

