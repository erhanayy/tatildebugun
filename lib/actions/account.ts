"use server";

import { auth, signOut } from "@/auth";
import { db } from "@/lib/db";
import { users, userPointsLedger, valueSharePools } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Parolanızı girmeniz zorunludur"),
  confirmationText: z
    .string()
    .trim()
    .refine(
      (val) => {
        const normalized = val.toLocaleUpperCase("tr-TR");
        return normalized === "SİL" || normalized === "SIL" || val.toUpperCase() === "DELETE";
      },
      { message: "Onay için SİL veya DELETE yazmalısınız" }
    ),
});

export async function deleteMyAccountAction(input: {
  password: string;
  confirmationText: string;
}): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Oturum bulunamadı. Lütfen tekrar giriş yapın." };
  }

  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Geçersiz doğrulama bilgisi." };
  }

  const userId = session.user.id;

  try {
    const [existingUser] = await db
      .select({
        id: users.id,
        password: users.password,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!existingUser) {
      return { success: false, error: "Kullanıcı hesabı bulunamadı." };
    }

    const passwordMatches = await bcrypt.compare(parsed.data.password, existingUser.password);
    if (!passwordMatches) {
      return { success: false, error: "Girdiğiniz parola hatalı." };
    }

    // Etkilenen sezon havuzu yıllarını silme öncesinde tespit et
    const userLedgerYears = await db
      .selectDistinct({ year: userPointsLedger.year })
      .from(userPointsLedger)
      .where(eq(userPointsLedger.userId, userId));

    // Referans zincirinde bu kullanıcıya bağlı diğer kullanıcıların referred_by alanını temizle
    await db
      .update(users)
      .set({ referredBy: null })
      .where(eq(users.referredBy, userId));

    // Kullanıcıyı kalıcı olarak sil (ilişkili tüm tablolar ON DELETE CASCADE ile temizlenir)
    await db.delete(users).where(eq(users.id, userId));

    // Etkilenen sezon havuzlarının toplam puanını gerçek defter toplamıyla senkronize et
    for (const row of userLedgerYears) {
      const sumRes = await db
        .select({
          total: sql<number>`COALESCE(SUM(${userPointsLedger.finalPoints}), 0)::int`,
        })
        .from(userPointsLedger)
        .where(eq(userPointsLedger.year, row.year));

      const exactPoolTotal = Math.max(0, Number(sumRes[0]?.total ?? 0));
      await db
        .update(valueSharePools)
        .set({ totalPoolPoints: exactPoolTotal, updatedAt: new Date() })
        .where(eq(valueSharePools.year, row.year));
    }

    try {
      await signOut({ redirect: false });
    } catch {
      // İstemci tarafında /login yönlendirmesi ayrıca yapılır
    }

    return { success: true };
  } catch (error) {
    console.error("deleteMyAccountAction error:", error instanceof Error ? error.message : "unknown");
    return {
      success: false,
      error: "Hesap silinirken bir sunucu hatası oluştu. Lütfen tekrar deneyin.",
    };
  }
}

