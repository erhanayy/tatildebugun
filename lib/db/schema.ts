import { pgTable, text, timestamp, boolean, uuid, index, uniqueIndex, varchar, doublePrecision, integer, jsonb } from "drizzle-orm/pg-core";

// Kullanıcı Rolleri: 'admin' (Yönetici), 'host' (Otel/Tesis/Tur Sahibi), 'guest' (Tatilci/Misafir)
export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: text("full_name").notNull(),
    email: text("email").unique(),
    phoneNumber: text("phone_number").unique(),
    password: text("password").notNull(),
    role: text("role", { enum: ["admin", "host", "guest"] }).default("guest").notNull(),
    avatarUrl: text("avatar_url"),
    bio: text("bio"),
    baseCountry: varchar("base_country", { length: 2 }).default("TR"),
    baseCity: varchar("base_city", { length: 100 }).default("İstanbul"),
    username: varchar("username", { length: 50 }).unique(),
    showFullName: boolean("show_full_name").default(true).notNull(),
    showEmail: boolean("show_email").default(true).notNull(),
    showPhone: boolean("show_phone").default(false).notNull(),
    onboardingCompleted: boolean("onboarding_completed").default(false).notNull(),
    preferredLanguage: varchar("preferred_language", { length: 5 }).default("tr").notNull(),
    searchPrivacy: varchar("search_privacy", { length: 20 }).default("public").notNull(),
    radarPrivacy: varchar("radar_privacy", { length: 20 }).default("public").notNull(),
    mapPrivacy: varchar("map_privacy", { length: 20 }).default("public").notNull(),
    forcePasswordChange: boolean("force_password_change").default(false).notNull(),
    verificationCode: text("verification_code"),
    verificationCodeExpiresAt: timestamp("verification_code_expires_at"),
    isActive: boolean("is_active").default(true).notNull(),
    lastLoginAt: timestamp("last_login_at"),
    travelerScore: integer("traveler_score").default(0).notNull(),
    referralCode: varchar("referral_code", { length: 30 }).unique(),
    referredBy: uuid("referred_by"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    emailIdx: index("users_email_idx").on(table.email),
    phoneIdx: uniqueIndex("users_phone_number_unique_idx").on(table.phoneNumber),
    usernameIdx: uniqueIndex("users_username_unique_idx").on(table.username),
    referralCodeIdx: uniqueIndex("users_referral_code_unique_idx").on(table.referralCode),
    referredByIdx: index("users_referred_by_idx").on(table.referredBy),
  })
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

// --- Ziyaretler / Geziler Tablosu ---
export const visits = pgTable(
  "visits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    countryCode: varchar("country_code", { length: 10 }).notNull(), // 'ES', 'TR', 'KKTC' vb.
    countryName: text("country_name").notNull(),
    cityName: text("city_name").notNull(),
    districtName: text("district_name"), // İlçe bilgisi (Opsiyonel: Kadıköy, Bodrum vb.)
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),

    // Tarih Seçenekleri: 'exact' (Kesin Başlangıç-Bitiş), 'month_year' (Yıl-Ay), 'timeless' (Tarihsiz / Zamansız)
    dateType: text("date_type", { enum: ["exact", "month_year", "timeless"] }).notNull(),
    startDate: timestamp("start_date"),
    endDate: timestamp("end_date"),
    visitYear: integer("visit_year"),
    visitMonth: integer("visit_month"),

    // Kalış Süresi ve Amaç (Zamansız kayıtlarda 0 gün)
    stayDurationDays: integer("stay_duration_days").default(0).notNull(),
    visitType: text("visit_type", { enum: ["touristic", "business", "checkin"] })
      .default("touristic")
      .notNull(),

    // Paylaşım ve Gizlilik
    visibility: text("visibility", {
      enum: ["public", "friend", "friends", "relative", "family", "private"],
    })
      .default("public")
      .notNull(),

    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("visits_user_idx").on(table.userId),
    countryIdx: index("visits_country_idx").on(table.countryCode),
    cityIdx: index("visits_city_idx").on(table.cityName),
  })
);

export type Visit = typeof visits.$inferSelect;
export type NewVisit = typeof visits.$inferInsert;

// --- Sosyal Bağlantılar (Arkadaş & Aile - Faz 2 Hazırlığı) ---
export const userConnections = pgTable(
  "user_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    targetUserId: uuid("target_user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    relationshipType: text("relationship_type", { enum: ["friend", "relative", "family"] }).notNull(),
    status: text("status", { enum: ["pending", "accepted", "blocked"] })
      .default("pending")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userConnIdx: index("user_conn_idx").on(table.userId, table.targetUserId),
  })
);

export type UserConnection = typeof userConnections.$inferSelect;
export type NewUserConnection = typeof userConnections.$inferInsert;

// --- 4. Rotalar / Seyahatler (Trips) Tablosu ---
export const trips = pgTable(
  "trips",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    title: text("title").notNull(), // Örn: 'Büyük İtalya Turu'
    description: text("description"),
    status: text("status", { enum: ["planned", "completed"] }).default("completed").notNull(),
    transportType: text("transport_type", {
      enum: ["flight", "car", "train", "bus", "motorbike", "bicycle", "mixed"],
    })
      .default("mixed")
      .notNull(),
    visibility: text("visibility", {
      enum: ["public", "friend", "friends", "relative", "family", "private"],
    })
      .default("public")
      .notNull(),
    startDate: timestamp("start_date"),
    endDate: timestamp("end_date"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    tripUserIdx: index("trips_user_idx").on(table.userId),
    tripStatusIdx: index("trips_status_idx").on(table.status),
  })
);

export type Trip = typeof trips.$inferSelect;
export type NewTrip = typeof trips.$inferInsert;

// --- 5. Rota Durakları (Trip Stops) Tablosu ---
export const tripStops = pgTable(
  "trip_stops",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tripId: uuid("trip_id")
      .references(() => trips.id, { onDelete: "cascade" })
      .notNull(),
    visitId: uuid("visit_id").references(() => visits.id, { onDelete: "set null" }),
    cityName: text("cityName").notNull(),
    countryCode: varchar("country_code", { length: 10 }).notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    stopOrder: integer("stop_order").notNull(), // 0: origin, 1..N: stops, N+1: return
    stopType: varchar("stop_type", { length: 20 }).default("stop").notNull(), // 'origin' | 'stop' | 'return'
    transportType: varchar("transport_type", { length: 30 }).default("flight"), // 'flight' | 'car' | 'train' | 'bus'
    arrivalDate: timestamp("arrival_date"),
    departureDate: timestamp("departure_date"),
    notes: text("notes"),
  },
  (table) => ({
    tripStopTripIdx: index("trip_stops_trip_idx").on(table.tripId),
    tripStopOrderIdx: index("trip_stops_order_idx").on(table.tripId, table.stopOrder),
  })
);

export type TripStop = typeof tripStops.$inferSelect;
export type NewTripStop = typeof tripStops.$inferInsert;

// --- 6. Sosyal Beğeniler / Reaksiyonlar Tablosu ---
export const reactions = pgTable(
  "reactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    targetType: text("target_type", { enum: ["visit", "trip"] }).notNull(),
    targetId: text("target_id").notNull(),
    reactionType: text("reaction_type", { enum: ["heart", "plane", "palm", "clap"] })
      .default("heart")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    reactionTargetIdx: index("reactions_target_idx").on(table.targetType, table.targetId),
    reactionUserIdx: index("reactions_user_idx").on(table.userId),
  })
);

export type Reaction = typeof reactions.$inferSelect;
export type NewReaction = typeof reactions.$inferInsert;

// --- 7. Sosyal Yorumlar Tablosu ---
export const comments = pgTable(
  "comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    targetType: text("target_type", { enum: ["visit", "trip"] }).notNull(),
    targetId: text("target_id").notNull(),
    commentText: text("comment_text").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    commentTargetIdx: index("comments_target_idx").on(table.targetType, table.targetId),
  })
);

export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;

// --- 8. Gezgin Eşleşmesi ve Tanışma Talepleri (Travel Match Requests) ---
export const travelMatches = pgTable(
  "travel_matches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    senderId: uuid("sender_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    receiverId: uuid("receiver_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    cityName: text("cityName").notNull(),
    overlapStartDate: timestamp("overlap_start_date"),
    overlapEndDate: timestamp("overlap_end_date"),
    status: text("status", { enum: ["pending", "accepted", "declined"] })
      .default("pending")
      .notNull(),
    relationshipType: text("relationship_type", { enum: ["friend", "relative", "family"] })
      .default("friend")
      .notNull(),
    introMessage: text("intro_message"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    matchUsersIdx: index("travel_matches_users_idx").on(table.senderId, table.receiverId),
    matchCityIdx: index("travel_matches_city_idx").on(table.cityName),
  })
);

export type TravelMatch = typeof travelMatches.$inferSelect;
export type NewTravelMatch = typeof travelMatches.$inferInsert;

// --- 9. Bildirimler ve Rozet Sistemi (Notifications & Badges) ---
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    actorId: uuid("actor_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    type: varchar("type", { length: 50 }).notNull(), // 'reaction', 'comment', 'match_request', 'match_accepted'
    targetType: varchar("target_type", { length: 50 }), // 'visit', 'trip', 'match'
    targetId: varchar("target_id", { length: 255 }),
    title: varchar("title", { length: 255 }).notNull(),
    content: text("content"),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userUnreadIdx: index("notifications_user_unread_idx").on(table.userId, table.isRead),
    userCreatedIdx: index("notifications_user_created_idx").on(table.userId, table.createdAt),
  })
);

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

// --- 10. Gezginler Arası Özel Mesajlaşma (Direct Messaging / Travel Chat) ---
export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    senderId: uuid("sender_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    receiverId: uuid("receiver_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    matchId: uuid("match_id").references(() => travelMatches.id, { onDelete: "set null" }),
    messageText: text("message_text").notNull(),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    messagesConvIdx: index("messages_conversation_idx").on(table.senderId, table.receiverId, table.createdAt),
    messagesUnreadIdx: index("messages_unread_idx").on(table.receiverId, table.isRead),
  })
);

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;

// --- 11. Turistik ve Özel Mekanlar Kataloğu (Places of Interest - POI) ---
export const placesOfInterest = pgTable(
  "places_of_interest",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    externalApiId: varchar("external_api_id", { length: 100 }), // Wikidata QID veya OpenTripMap XID
    apiSource: varchar("api_source", { length: 50 }).default("wikidata"), // 'wikidata' | 'opentripmap' | 'custom'
    countryCode: varchar("country_code", { length: 10 }).notNull(),
    cityName: varchar("city_name", { length: 100 }).notNull(),
    citySlug: varchar("city_slug", { length: 120 }),
    name: varchar("name", { length: 200 }).notNull(),
    placeSlug: varchar("place_slug", { length: 220 }),
    category: varchar("category", { length: 50 }).default("monument").notNull(), // 'monument' | 'museum' | 'historic' | 'cafe' | 'restaurant' | 'shop' | 'nature' | 'view' | 'other'
    description: text("description"),
    summaryTr: text("summary_tr"),
    summaryEn: text("summary_en"),
    imageUrl: text("image_url"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    isCustom: boolean("is_custom").default(false).notNull(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    poiCityIdx: index("places_of_interest_city_idx").on(table.cityName, table.countryCode),
    poiCitySlugIdx: index("places_of_interest_city_slug_idx").on(table.citySlug),
    poiCityPlaceSlugIdx: index("places_of_interest_city_place_slug_idx").on(table.citySlug, table.placeSlug),
    poiExternalIdx: index("places_of_interest_external_idx").on(table.externalApiId),
    poiCategoryIdx: index("places_of_interest_category_idx").on(table.category),
  })
);

export type PlaceOfInterest = typeof placesOfInterest.$inferSelect;
export type NewPlaceOfInterest = typeof placesOfInterest.$inferInsert;

// --- 12. Tur Gezi Günlüğü ve Zaman Damgalı Mekan Ziyaretleri (Trip Place Visits) ---
export const tripPlaceVisits = pgTable(
  "trip_place_visits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    tripId: uuid("trip_id")
      .references(() => trips.id, { onDelete: "cascade" })
      .notNull(),
    stopId: uuid("stop_id").references(() => tripStops.id, { onDelete: "set null" }),
    placeId: uuid("place_id")
      .references(() => placesOfInterest.id, { onDelete: "cascade" })
      .notNull(),
    visitedAt: timestamp("visited_at").defaultNow().notNull(), // Tıklandığı anın tam zaman damgası
    notes: text("notes"),
    userRating: integer("user_rating"), // 1-5 yıldız puanlama
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    tpvUserTripIdx: index("trip_place_visits_user_trip_idx").on(table.userId, table.tripId),
    tpvTripStopIdx: index("trip_place_visits_trip_stop_idx").on(table.tripId, table.stopId),
    tpvPlaceIdx: index("trip_place_visits_place_idx").on(table.placeId),
    tpvVisitedAtIdx: index("trip_place_visits_visited_at_idx").on(table.visitedAt),
  })
);

export type TripPlaceVisit = typeof tripPlaceVisits.$inferSelect;
export type NewTripPlaceVisit = typeof tripPlaceVisits.$inferInsert;

// --- 13. Şehir Günlük Yürüyüş Rotaları (City Daily Walking Itineraries) ---
export const cityItineraries = pgTable(
  "city_itineraries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cityName: varchar("city_name", { length: 100 }).notNull(),
    countryCode: varchar("country_code", { length: 10 }).notNull(),
    dayNumber: integer("day_number").notNull(), // 1, 2, 3, 4, 5
    title: varchar("title", { length: 200 }).notNull(), // Örn: 'Antik Roma ve İmparatorluk Vadisi'
    theme: varchar("theme", { length: 100 }), // Örn: 'Antik Tarih & Arkeoloji'
    description: text("description"), // Rota hikayesi ve günlük gezi ipuçları
    totalDistanceMeters: integer("total_distance_meters").default(0).notNull(), // Örn: 8400 m
    estimatedSteps: integer("estimated_steps").default(0).notNull(), // Örn: 12000 adım
    estimatedDurationMinutes: integer("estimated_duration_minutes").default(0).notNull(), // Örn: 300 dk (5 saat)
    stops: jsonb("stops").$type<Array<{
      orderIndex: number;
      placeId?: string;
      name: string;
      category?: string;
      latitude: number;
      longitude: number;
      imageUrl?: string;
      estimatedMinutes?: number;
      walkingTip?: string;
    }>>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    cityDayIdx: index("city_itineraries_city_day_idx").on(table.cityName, table.dayNumber),
    cityCountryIdx: index("city_itineraries_city_country_idx").on(table.cityName, table.countryCode),
  })
);

export type CityItinerary = typeof cityItineraries.$inferSelect;
export type NewCityItinerary = typeof cityItineraries.$inferInsert;

// --- 14. Sözleşmeler ve KVKK Onay Takibi (Contracts & KVKK Compliance) ---
export const contracts = pgTable(
  "contracts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    type: text("type", { enum: ["KVKK", "USER_AGREEMENT", "PRIVACY_POLICY", "OTHER"] }).notNull(),
    version: varchar("version", { length: 50 }).notNull(), // Örn: '1.0.0', '2026-Kasım'
    title: text("title").notNull(), // Örn: 'KVKK ve Açık Rıza Metni'
    content: text("content").notNull(), // Markdown / Metin
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    typeIdx: index("contracts_type_idx").on(table.type),
    activeIdx: index("contracts_active_idx").on(table.isActive),
  })
);

export type Contract = typeof contracts.$inferSelect;
export type NewContract = typeof contracts.$inferInsert;

export const userContracts = pgTable(
  "user_contracts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    contractId: uuid("contract_id")
      .references(() => contracts.id, { onDelete: "cascade" })
      .notNull(),
    acceptedAt: timestamp("accepted_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("user_contracts_user_idx").on(table.userId),
    contractIdx: index("user_contracts_contract_idx").on(table.contractId),
  })
);

export type UserContract = typeof userContracts.$inferSelect;
export type NewUserContract = typeof userContracts.$inferInsert;

// --- 16. Keşfet Akışından Gezgin Gizleme (Feed Mutes) Tablosu ---
export const feedMutes = pgTable(
  "feed_mutes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    mutedUserId: uuid("muted_user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userMutedIdx: uniqueIndex("feed_mutes_user_muted_unique_idx").on(table.userId, table.mutedUserId),
    userIdx: index("feed_mutes_user_idx").on(table.userId),
    mutedUserIdx: index("feed_mutes_muted_user_idx").on(table.mutedUserId),
  })
);

export type FeedMute = typeof feedMutes.$inferSelect;
export type NewFeedMute = typeof feedMutes.$inferInsert;

// --- 17. Giriş Logları (Login Logs) Tablosu (DAU, WAU, MAU, YAU İstatistikleri) ---
export const loginLogs = pgTable(
  "login_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ipAddress: varchar("ip_address", { length: 50 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("login_logs_user_idx").on(table.userId),
    createdAtIdx: index("login_logs_created_at_idx").on(table.createdAt),
  })
);

export type LoginLog = typeof loginLogs.$inferSelect;
export type NewLoginLog = typeof loginLogs.$inferInsert;

// --- 18. Başarım Rozetleri Kataloğu (Badges) Tablosu ---
export const badges = pgTable("badges", {
  id: varchar("id", { length: 50 }).primaryKey(), // 'world_citizen', 'history_hunter' vb.
  titleTr: varchar("title_tr", { length: 100 }).notNull(),
  titleEn: varchar("title_en", { length: 100 }).notNull(),
  descriptionTr: text("description_tr").notNull(),
  descriptionEn: text("description_en").notNull(),
  icon: varchar("icon", { length: 50 }).notNull(),
  category: varchar("category", { length: 30 }).default("travel").notNull(),
  requiredPoints: integer("required_points").default(0).notNull(),
});

export type Badge = typeof badges.$inferSelect;
export type NewBadge = typeof badges.$inferInsert;

// --- 19. Kullanıcı Rozetleri (User Badges) Tablosu ---
export const userBadges = pgTable(
  "user_badges",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    badgeId: varchar("badge_id", { length: 50 })
      .references(() => badges.id, { onDelete: "cascade" })
      .notNull(),
    unlockedAt: timestamp("unlocked_at").defaultNow().notNull(),
  },
  (table) => ({
    userBadgeUnique: uniqueIndex("user_badges_unique").on(table.userId, table.badgeId),
    userIdx: index("user_badges_user_idx").on(table.userId),
  })
);

export type UserBadge = typeof userBadges.$inferSelect;
export type NewUserBadge = typeof userBadges.$inferInsert;

// --- 20. Oyunlaştırma & Değer Paylaşımı Defteri (User Points Ledger) Tablosu ---
export const userPointsLedger = pgTable(
  "user_points_ledger",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    actionType: varchar("action_type", { length: 50 }).notNull(), // 'daily_login', 'comment_like', 'create_pin', 'checkin_pin', 'b2b_purchase', 'referral_passive', 'carry_over', 'admin_penalty', 'admin_reward'
    basePoints: integer("base_points").notNull(),
    multiplier: doublePrecision("multiplier").default(1.0).notNull(),
    finalPoints: integer("final_points").notNull(),
    referenceId: varchar("reference_id", { length: 100 }), // örn: visit_id, comment_id, target_user_id
    referenceType: varchar("reference_type", { length: 50 }), // 'visit', 'comment', 'user', 'b2b_order'
    year: integer("year").default(2026).notNull(),
    ruleVersion: varchar("rule_version", { length: 20 }).default("v1.0").notNull(),
    description: text("description"),
    metadata: jsonb("metadata").$type<Record<string, any>>().default({}),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("user_points_ledger_user_idx").on(table.userId),
    yearIdx: index("user_points_ledger_year_idx").on(table.year),
    actionTypeIdx: index("user_points_ledger_action_type_idx").on(table.actionType),
    userYearIdx: index("user_points_ledger_user_year_idx").on(table.userId, table.year),
    createdAtIdx: index("user_points_ledger_created_at_idx").on(table.createdAt),
  })
);

export type UserPointsLedger = typeof userPointsLedger.$inferSelect;
export type NewUserPointsLedger = typeof userPointsLedger.$inferInsert;

// --- 21. Değer Paylaşımı Sezon Havuzları (Value Share Season Pools) ---
export const valueSharePools = pgTable(
  "value_share_pools",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    year: integer("year").unique().notNull(), // örn: 2026
    seasonTitleTr: varchar("season_title_tr", { length: 100 }).notNull(),
    seasonTitleEn: varchar("season_title_en", { length: 100 }).notNull(),
    estimatedNetProfit: integer("estimated_net_profit").default(1000000).notNull(), // Simülasyon net kârı (TL)
    profitCurrency: varchar("profit_currency", { length: 10 }).default("TRY").notNull(),
    poolSharePercentage: doublePrecision("pool_share_percentage").default(20.0).notNull(), // Topluluk havuz payı (%20)
    status: varchar("status", { length: 30 }).default("active").notNull(), // 'active', 'calculating', 'distributed', 'closed'
    totalPoolPoints: integer("total_pool_points").default(0).notNull(),
    ruleVersion: varchar("rule_version", { length: 20 }).default("v1.0").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  }
);

export type ValueSharePool = typeof valueSharePools.$inferSelect;
export type NewValueSharePool = typeof valueSharePools.$inferInsert;

// --- 22. UGC İçerik & Kullanıcı Bildirimleri (Content Reports - Apple 1.2 & Google Play) ---
export const contentReports = pgTable(
  "content_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reporterId: uuid("reporter_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    reportedUserId: uuid("reported_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    targetType: varchar("target_type", { length: 30 }).notNull(), // 'visit' | 'trip' | 'comment' | 'user'
    targetId: varchar("target_id", { length: 100 }).notNull(),
    reason: varchar("reason", { length: 50 }).notNull(), // 'spam' | 'harassment' | 'inappropriate' | 'misleading' | 'other'
    details: text("details"),
    status: varchar("status", { length: 20 }).default("pending").notNull(), // 'pending' | 'reviewed' | 'dismissed' | 'action_taken'
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    reporterIdx: index("content_reports_reporter_idx").on(table.reporterId),
    reportedUserIdx: index("content_reports_reported_user_idx").on(table.reportedUserId),
    statusIdx: index("content_reports_status_idx").on(table.status),
    createdAtIdx: index("content_reports_created_at_idx").on(table.createdAt),
  })
);

export type ContentReport = typeof contentReports.$inferSelect;
export type NewContentReport = typeof contentReports.$inferInsert;

// --- 23. Seyahat Satış Ortaklığı Ayarları (Partner Settings - Faz 1 + Ödül Cüzdanı) ---
export const partnerSettings = pgTable("partner_settings", {
  partnerKey: varchar("partner_key", { length: 40 }).primaryKey(), // 'yesim' | 'airalo' | 'getyourguide' | 'flights' | 'car_rental' | 'transfer' | 'luggage' | 'flight_claim' | 'booking' | 'insurance'
  displayName: varchar("display_name", { length: 80 }).notNull(),
  commissionHint: varchar("commission_hint", { length: 60 }).default("").notNull(),
  isEnabled: boolean("is_enabled").default(true).notNull(),
  affiliateId: varchar("affiliate_id", { length: 160 }).default("").notNull(),
  customBaseUrl: text("custom_base_url").default("").notNull(),
  cashbackEnabled: boolean("cashback_enabled").default(false).notNull(),
  userSharePct: doublePrecision("user_share_pct").default(25.0).notNull(),
  confirmDays: integer("confirm_days").default(45).notNull(),
  cashbackBadgeTr: varchar("cashback_badge_tr", { length: 60 }).default("").notNull(),
  cashbackBadgeEn: varchar("cashback_badge_en", { length: 60 }).default("").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type PartnerSetting = typeof partnerSettings.$inferSelect;
export type NewPartnerSetting = typeof partnerSettings.$inferInsert;

// --- 24. Seyahat Satış Ortaklığı Tıklama Analitiği (Affiliate Clicks - Sıfır PII) ---
export const affiliateClicks = pgTable(
  "affiliate_clicks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    partnerKey: varchar("partner_key", { length: 40 }).notNull(),
    placement: varchar("placement", { length: 60 }).notNull(), // 'tatildeyim_banner' | 'place_card' | 'route_drawer' | 'home_banner' | 'home_city_card'
    countryCode: varchar("country_code", { length: 12 }),
    cityName: varchar("city_name", { length: 120 }),
    placeName: varchar("place_name", { length: 180 }),
    locale: varchar("locale", { length: 10 }).default("tr").notNull(),
    subId: varchar("sub_id", { length: 40 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    partnerIdx: index("affiliate_clicks_partner_idx").on(table.partnerKey),
    placementIdx: index("affiliate_clicks_placement_idx").on(table.placement),
    createdAtIdx: index("affiliate_clicks_created_at_idx").on(table.createdAt),
    cityIdx: index("affiliate_clicks_city_idx").on(table.cityName),
  })
);

export type AffiliateClick = typeof affiliateClicks.$inferSelect;
export type NewAffiliateClick = typeof affiliateClicks.$inferInsert;

// --- 25. Parametrik Ödül Cüzdanı & Hediye Çeki Konfigürasyonu (Singleton id = 1) ---
export const rewardWalletConfig = pgTable("reward_wallet_config", {
  id: integer("id").primaryKey(),
  minRedemptionTry: integer("min_redemption_try").default(250).notNull(),
  tier2RedemptionTry: integer("tier2_redemption_try").default(500).notNull(),
  minRedemptionUsdCents: integer("min_redemption_usd_cents").default(1000).notNull(),
  tier2RedemptionUsdCents: integer("tier2_redemption_usd_cents").default(2500).notNull(),
  usdToTryRate: doublePrecision("usd_to_try_rate").default(35.0).notNull(),
  enabledBrands: jsonb("enabled_brands")
    .$type<string[]>()
    .default(["migros_tr", "trendyol_tr", "amazon_tr", "amazon_global"])
    .notNull(),
  lastSyncAt: timestamp("last_sync_at"),
  lastSyncSummary: text("last_sync_summary").default("").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type RewardWalletConfig = typeof rewardWalletConfig.$inferSelect;

// --- 26. Ödül Cüzdanı Muhasebe Defteri (🟡 pending -> 🟢 confirmed -> 🔴 cancelled) ---
export const rewardWalletEntries = pgTable(
  "reward_wallet_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    sourceType: varchar("source_type", { length: 30 }).notNull(), // 'affiliate_cashback' | 'season_pool_payout' | 'admin_adjustment'
    partnerKey: varchar("partner_key", { length: 40 }),
    externalActionId: varchar("external_action_id", { length: 120 }),
    subId: varchar("sub_id", { length: 40 }),
    grossCommissionCents: integer("gross_commission_cents").default(0).notNull(),
    userSharePct: doublePrecision("user_share_pct").default(25.0).notNull(),
    amountCents: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 10 }).default("USD").notNull(),
    status: varchar("status", { length: 20 }).default("pending").notNull(), // 'pending' | 'confirmed' | 'cancelled'
    estimatedConfirmAt: timestamp("estimated_confirm_at"),
    confirmedAt: timestamp("confirmed_at"),
    descriptionTr: text("description_tr").default("").notNull(),
    descriptionEn: text("description_en").default("").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    userStatusIdx: index("reward_wallet_entries_user_status_idx").on(table.userId, table.status),
    createdIdx: index("reward_wallet_entries_created_idx").on(table.createdAt),
    subIdIdx: index("reward_wallet_entries_sub_id_idx").on(table.subId),
  })
);

export type RewardWalletEntry = typeof rewardWalletEntries.$inferSelect;
export type NewRewardWalletEntry = typeof rewardWalletEntries.$inferInsert;

// --- 27. Dijital Hediye Çeki Talepleri & Teslimatları ---
export const giftCardRedemptions = pgTable(
  "gift_card_redemptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    brandKey: varchar("brand_key", { length: 40 }).notNull(), // 'migros_tr' | 'trendyol_tr' | 'amazon_tr' | 'amazon_global'
    region: varchar("region", { length: 10 }).default("TR").notNull(), // 'TR' | 'GLOBAL'
    amountCents: integer("amount_cents").notNull(),
    displayValue: varchar("display_value", { length: 40 }).notNull(),
    status: varchar("status", { length: 20 }).default("requested").notNull(), // 'requested' | 'fulfilled' | 'rejected'
    voucherCode: text("voucher_code"),
    voucherInstructions: text("voucher_instructions"),
    fulfillmentProvider: varchar("fulfillment_provider", { length: 30 }).default("manual_admin").notNull(),
    adminNote: text("admin_note"),
    fulfilledBy: uuid("fulfilled_by").references(() => users.id, { onDelete: "set null" }),
    fulfilledAt: timestamp("fulfilled_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    userStatusIdx: index("gift_card_redemptions_user_status_idx").on(table.userId, table.status),
    statusCreatedIdx: index("gift_card_redemptions_status_created_idx").on(table.status, table.createdAt),
  })
);

export type GiftCardRedemption = typeof giftCardRedemptions.$inferSelect;
export type NewGiftCardRedemption = typeof giftCardRedemptions.$inferInsert;

// --- 28. Travelpayouts Senkronizasyon Geçmişi Logları (Sıfır PII) ---
export const rewardSyncLogs = pgTable(
  "reward_sync_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    triggerSource: varchar("trigger_source", { length: 20 }).default("manual_admin").notNull(),
    success: boolean("success").default(true).notNull(),
    fetchedCount: integer("fetched_count").default(0).notNull(),
    matchedCount: integer("matched_count").default(0).notNull(),
    createdPendingCount: integer("created_pending_count").default(0).notNull(),
    promotedToGreenCount: integer("promoted_to_green_count").default(0).notNull(),
    cancelledCount: integer("cancelled_count").default(0).notNull(),
    skippedNonCashbackCount: integer("skipped_non_cashback_count").default(0).notNull(),
    message: text("message").default("").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    createdIdx: index("reward_sync_logs_created_idx").on(table.createdAt),
  })
);

export type RewardSyncLog = typeof rewardSyncLogs.$inferSelect;

// --- 29. Resmi Sosyal Medya Vitrin Talepleri ("Kartımı @alltripx'te Paylaş") ---
export const socialShowcaseRequests = pgTable(
  "social_showcase_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    consentGranted: boolean("consent_granted").default(true).notNull(),
    consentAt: timestamp("consent_at").defaultNow().notNull(),
    allowHomepageShowcase: boolean("allow_homepage_showcase").default(true).notNull(),
    showOnHomepage: boolean("show_on_homepage").default(false).notNull(),
    cardScope: varchar("card_scope", { length: 20 }).default("all").notNull(), // 'all' | 'international' | 'domestic' | 'country'
    countryCode: varchar("country_code", { length: 10 }),
    displayMode: varchar("display_mode", { length: 20 }).default("username_only").notNull(), // 'anonymous' | 'username_only' | 'full_name'
    shareAvatar: boolean("share_avatar").default(false).notNull(),
    shareUsername: boolean("share_username").default(true).notNull(),
    instagramHandle: varchar("instagram_handle", { length: 60 }),
    xHandle: varchar("x_handle", { length: 60 }),
    facebookHandle: varchar("facebook_handle", { length: 100 }),
    youtubeHandle: varchar("youtube_handle", { length: 60 }),
    tiktokHandle: varchar("tiktok_handle", { length: 60 }),
    userNote: varchar("user_note", { length: 280 }),
    status: varchar("status", { length: 20 }).default("pending").notNull(), // 'pending' | 'featured' | 'withdrawn' | 'archived'
    featuredAt: timestamp("featured_at"),
    featuredPlatforms: text("featured_platforms"), // virgülle ayrılmış: 'instagram,x,facebook,youtube'
    featuredPostUrl: text("featured_post_url"),
    adminNote: text("admin_note"),
    featuredBy: uuid("featured_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    userUniqueIdx: uniqueIndex("social_showcase_requests_user_unique_idx").on(table.userId),
    statusIdx: index("social_showcase_requests_status_idx").on(table.status, table.updatedAt),
  })
);

export type SocialShowcaseRequest = typeof socialShowcaseRequests.$inferSelect;
export type NewSocialShowcaseRequest = typeof socialShowcaseRequests.$inferInsert;







