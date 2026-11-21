"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { contentReports, feedMutes } from "@/lib/db/schema";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const reportContentSchema = z.object({
  targetType: z.enum(["visit", "trip", "comment", "user"]),
  targetId: z.string().min(1).max(100),
  reportedUserId: z.string().uuid().optional().nullable(),
  reason: z.enum(["spam", "harassment", "inappropriate", "misleading", "other"]),
  details: z.string().trim().max(500).optional().nullable(),
  alsoMuteUser: z.boolean().optional().default(true),
});

export type ReportReason = z.infer<typeof reportContentSchema>["reason"];

export async function reportContentAction(input: {
  targetType: "visit" | "trip" | "comment" | "user";
  targetId: string;
  reportedUserId?: string | null;
  reason: ReportReason;
  details?: string | null;
  alsoMuteUser?: boolean;
}): Promise<{ success: boolean; error?: string; reportId?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Bildirim göndermek için giriş yapmalısınız." };
  }

  const parsed = reportContentSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Geçersiz bildirim formu." };
  }

  const reporterId = session.user.id;
  if (parsed.data.reportedUserId && parsed.data.reportedUserId === reporterId) {
    return { success: false, error: "Kendi içeriğinizi bildiremezsiniz." };
  }

  try {
    const [inserted] = await db
      .insert(contentReports)
      .values({
        reporterId,
        reportedUserId: parsed.data.reportedUserId || null,
        targetType: parsed.data.targetType,
        targetId: parsed.data.targetId,
        reason: parsed.data.reason,
        details: parsed.data.details || null,
        status: "pending",
      })
      .returning({ id: contentReports.id });

    // Apple 1.2 UGC en iyi pratik: Kullanıcı isterse bildirilen hesabı akıştan anında gizle
    if (parsed.data.alsoMuteUser && parsed.data.reportedUserId) {
      await db
        .insert(feedMutes)
        .values({
          userId: reporterId,
          mutedUserId: parsed.data.reportedUserId,
        })
        .onConflictDoNothing();
    }

    revalidatePath("/feed");
    return { success: true, reportId: inserted.id };
  } catch (error) {
    console.error("reportContentAction error:", error instanceof Error ? error.message : "unknown");
    return { success: false, error: "Bildirim kaydedilemedi. Lütfen tekrar deneyin." };
  }
}
