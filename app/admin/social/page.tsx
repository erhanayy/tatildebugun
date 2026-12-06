import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Share2 } from "lucide-react";
import { AppHeader } from "@/components/navigation/app-header";
import { getAdminSocialShowcaseQueue } from "@/lib/actions/social-showcase";
import { AdminSocialView } from "@/components/admin/admin-social-view";

export const dynamic = "force-dynamic";

export default async function AdminSocialShowcasePage() {
  const session = await auth();
  if (!session?.user || (session.user as { role?: string }).role !== "admin") {
    redirect("/dashboard");
  }

  const queue = await getAdminSocialShowcaseQueue();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <AppHeader user={session.user} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 pb-24">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-cyan-400 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Yönetim Merkezine Dön</span>
            </Link>
            <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-pink-500/15 border border-pink-500/35 text-pink-300 flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5" />
              </span>
              <span>Sosyal Vitrin &amp; @alltripx Paylaşım Kuyruğu</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Kartının paylaşılmasına açık rıza veren gezginlerin kartını tek tıkla PNG indir,
              @etiketli metni kopyala, paylaşınca bildirim gönder veya Ana Sayfa vitrinine al.
            </p>
          </div>
        </div>

        <AdminSocialView initialRows={queue} />
      </main>
    </div>
  );
}

