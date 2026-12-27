import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
// Relative, not "@/": drizzle-kit loads this file outside the Next resolver.
import type { DescriptionFields } from "../strava-description-fields";
import type { DayFlag } from "../day-flags";

/** Postgres tsvector — drizzle has no built-in type (v0.15 recall FTS). */
const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

// ── Better Auth tables (field names per Better Auth drizzle adapter) ─────────

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role", { enum: ["owner", "member"] })
    .notNull()
    .default("member"),
  // IANA zone the athlete's days and hours are read in (docs/TIMEZONES.md).
  // Null means the server's zone. Read only through getUserTimezone.
  timezone: text("timezone"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const accounts = pgTable("accounts", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ── App tables ───────────────────────────────────────────────────────────────

export const invites = pgTable("invites", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  email: text("email"),
  invitedBy: text("invited_by")
    .notNull()
    .references(() => users.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedByUserId: text("used_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const connections = pgTable(
  "connections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider", {
      enum: [
        "intervals_icu",
        "strava",
        "google_calendar",
        "whoop",
        "oura",
        "withings",
        "apple_health",
      ],
    }).notNull(),
    // AES-256-GCM encrypted (see lib/crypto.ts). For intervals.icu this is the
    // API key; for Strava, access + refresh tokens.
    encryptedAccessToken: text("encrypted_access_token").notNull(),
    encryptedRefreshToken: text("encrypted_refresh_token"),
    externalAthleteId: text("external_athlete_id").notNull(),
    externalAthleteName: text("external_athlete_name"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    status: text("status", { enum: ["active", "error", "revoked"] })
      .notNull()
      .default("active"),
    lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
    lastError: text("last_error"),
    // v0.15: activity-poll cursor — set every poll attempt, success or not.
    lastActivityPollAt: timestamp("last_activity_poll_at", {
      withTimezone: true,
    }),
    // v0.33: morning wellness re-pull cursor — same stamp-first discipline.
    lastWellnessPollAt: timestamp("last_wellness_poll_at", {
      withTimezone: true,
    }),
    // v0.34: how often to re-pull wellness, in minutes. null = app default,
    // 0 = daily sync only. See wellness-refresh.ts.
    wellnessPollIntervalMin: smallint("wellness_poll_interval_min"),
    // v0.6: true only when the OAuth grant includes activity:write
    // (Strava description write-back). Flipped false on write auth failures.
    stravaWriteEnabled: boolean("strava_write_enabled")
      .notNull()
      .default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("connections_user_provider_uq").on(t.userId, t.provider)]
);

export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // provider doubles as data provenance — Strava rows are excluded from
    // AI-coach/MCP context by default (Strava API AI clause).
    provider: text("provider", {
      enum: ["intervals_icu", "strava", "manual"],
    }).notNull(),
    externalId: text("external_id").notNull(),
    startDate: timestamp("start_date", { withTimezone: true }).notNull(),
    // True UTC instant, added alongside startDate to fix a storage bug: the
    // intervals.icu connector used to store the athlete's local wall-clock
    // time as if it were UTC. startDate now holds the true instant (for
    // age/freshness/ordering); startDateLocal holds the athlete's wall-clock
    // time (for local-day/hour bucketing) — see
    // docs/specs/2026-07-23-activity-timezone-fix-design.md.
    startDateLocal: timestamp("start_date_local", { withTimezone: true }),
    sport: text("sport").notNull(),
    name: text("name"),
    durationS: integer("duration_s"),
    distanceM: real("distance_m"),
    load: real("load"), // TSS-like training load
    avgHr: real("avg_hr"),
    avgPower: real("avg_power"),
    elevationM: real("elevation_m"),
    raw: jsonb("raw"),
    // v0.15 post-ride loop. debriefState null = never eligible (pre-v0.15
    // rows and historical imports get no retroactive prompts).
    perceivedExertion: real("perceived_exertion"),
    feel: text("feel", { enum: ["strong", "normal", "weak"] }),
    debriefNotes: text("debrief_notes"),
    debriefState: text("debrief_state", {
      enum: ["pending", "answered", "skipped", "expired"],
    }),
    /**
     * When the card went up — the moment `debriefState` became `pending`.
     *
     * The lifecycle expires an untouched card the day after the athlete was
     * shown it, and this is the only column that records which day that was.
     * Keying that off the ACTIVITY's date instead is what made a second ride
     * of a day unanswerable: with one pending debrief allowed per user, ride
     * two is promoted the NEXT morning, and a rule reading "the ride is not
     * from today" expired it at the following 15-minute tick — after its push
     * had already gone out. NULL on rows promoted before v0.139.0, where the
     * lifecycle falls back to the old rule so they still expire.
     */
    debriefPendingAt: timestamp("debrief_pending_at", { withTimezone: true }),
    debriefThreadId: uuid("debrief_thread_id").references(
      () => chatThreads.id,
      {
        onDelete: "set null",
      }
    ),
    /**
     * The athlete's own answer to "was this your planned session?", asked in
     * the post-ride debrief.
     *
     * NULL IS LOAD-BEARING and is not `false`: it means the question was never
     * asked. True of every row written before v0.132.0, and of every activity
     * on a day with no planned session, where the question has no true answer
     * and is not shown.
     *
     * Only the athlete can supply this. `bookWeekActuals` books a day's load
     * from the activities table automatically but deliberately never touches
     * `status`, because "an activity ended today" says nothing about whether
     * the PLANNED session is the one that happened — the defect that told
     * someone who rode a 20-minute commute their 90-minute threshold session
     * was complete (src/app/page.tsx). This column is that missing fact.
     */
    wasPlannedSession: boolean("was_planned_session"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewAttempts: integer("review_attempts").notNull().default(0),
    // Short (~1 sentence) summary of the ride review, distinct from the
    // full review posted to the debrief chat thread; feeds the optional
    // "review" Strava description field.
    reviewSummary: text("review_summary"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("activities_provider_external_uq").on(
      t.userId,
      t.provider,
      t.externalId
    ),
    index("activities_user_start_idx").on(t.userId, t.startDate),
    index("activities_user_debrief_idx").on(t.userId, t.debriefState),
  ]
);

export const activityStreams = pgTable(
  "activity_streams",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    activityId: uuid("activity_id")
      .notNull()
      .references(() => activities.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // time | heartrate | watts | velocity_smooth | altitude
    data: jsonb("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("activity_streams_activity_type_uq").on(t.activityId, t.type),
  ]
);

export const wellnessDaily = pgTable(
  "wellness_daily",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    hrvMs: real("hrv_ms"), // rMSSD
    restingHr: real("resting_hr"),
    sleepSecs: integer("sleep_secs"),
    sleepScore: real("sleep_score"), // 0-100
    // v0.11 wearables: staged sleep + bed window (the data v0.9.0 had to
    // delete cards for), plus vitals the new providers measure.
    sleepDeepSecs: integer("sleep_deep_secs"),
    sleepRemSecs: integer("sleep_rem_secs"),
    sleepLightSecs: integer("sleep_light_secs"),
    sleepAwakeSecs: integer("sleep_awake_secs"),
    bedStart: timestamp("bed_start", { withTimezone: true }),
    bedEnd: timestamp("bed_end", { withTimezone: true }),
    tempDeviationC: real("temp_deviation_c"),
    respiratoryRate: real("respiratory_rate"),
    bloodOxygenPct: real("blood_oxygen_pct"),
    wristTempC: real("wrist_temp_c"),
    systolic: real("systolic"),
    diastolic: real("diastolic"),
    bodyFatPct: real("body_fat_pct"),
    // Raw provider (intervals.icu) values only — null for any day it hasn't
    // synced, including every day for a manual-only or Strava-only athlete.
    // Read through resolveEffectiveLoad() (training-load.ts) via
    // daily_metrics.ctl/atl below, never directly — see
    // docs/specs/2026-08-10-ctl-atl-tsb-readiness-ownership-design.md.
    ctl: real("ctl"),
    atl: real("atl"),
    eftp: real("eftp"),
    vo2max: real("vo2max"),
    sleepingHr: real("sleeping_hr"), // intervals.icu avgSleepingHR
    hrvSdnnMs: real("hrv_sdnn_ms"), // SDNN — hrvMs above is rMSSD
    readiness: real("readiness"),
    hydrationL: real("hydration_l"),
    steps: integer("steps"),
    sleepQuality: integer("sleep_quality"), // raw 1-5, scale unverified
    rampRate: real("ramp_rate"),
    pMax: real("p_max"),
    wPrime: real("w_prime"),
    weightKg: real("weight_kg"),
    bmi: real("bmi"),
    leanMassKg: real("lean_mass_kg"),
    waistCm: real("waist_cm"),
    energy1_10: integer("energy_1_10"),
    soreness1_10: integer("soreness_1_10"),
    stress1_10: integer("stress_1_10"),
    mood: text("mood"),
    tags: jsonb("tags").$type<string[]>(),
    // Facts that invalidate the day as a baseline reference (ill/travel/
    // altitude). null and [] both mean "a normal day". See lib/day-flags.ts.
    dayFlags: jsonb("day_flags").$type<DayFlag[]>(),
    notes: text("notes"),
    // v0.15 recall FTS over journal notes (see chatMessages.search).
    search: tsvector("search").generatedAlwaysAs(
      (): SQL => sql`to_tsvector('simple', coalesce(notes, ''))`
    ),
    source: text("source", {
      enum: [
        "intervals_icu",
        "manual",
        "strava",
        "whoop",
        "oura",
        "withings",
        "apple_health",
      ],
    })
      .notNull()
      .default("intervals_icu"),
    // v0.11: per-field provenance — which source owns each populated field.
    // null on legacy rows (every field then belongs to `source`).
    fieldSources: jsonb("field_sources").$type<Record<string, string>>(),
    raw: jsonb("raw"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("wellness_user_date_uq").on(t.userId, t.date),
    index("wellness_user_date_idx").on(t.userId, t.date),
    index("wellness_search_idx").using("gin", t.search),
  ]
);

export const dailyMetrics = pgTable(
  "daily_metrics",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    readiness: real("readiness"), // 0-100; null while calibrating
    band: text("band", { enum: ["green", "amber", "red", "calibrating"] }),
    componentScores: jsonb("component_scores"),
    hrvBaselineMean: real("hrv_baseline_mean"), // mean of ln(hrv), 60d
    hrvBaselineSd: real("hrv_baseline_sd"),
    rhrBaselineMean: real("rhr_baseline_mean"),
    rhrBaselineSd: real("rhr_baseline_sd"),
    tsb: real("tsb"), // CTL − ATL (conventional sign)
    // v0.10 Honest Load: effective training-load state for the day.
    // Provider (intervals.icu) values win; the native engine fills gaps.
    // Authoritative — the one source every consumer should read (dashboard,
    // get_fitness_summary, get_training_load_summary, coach context); never
    // wellness_daily.ctl/atl directly, which is only the raw provider input
    // this resolution consumes. See
    // docs/specs/2026-08-10-ctl-atl-tsb-readiness-ownership-design.md.
    ctl: real("ctl"),
    atl: real("atl"),
    loadSource: text("load_source", { enum: ["provider", "computed"] }),
    /** Which HRV metric scored this day — see src/lib/hrv-source.ts. Null
     *  when neither metric had a calibrated baseline, i.e. no HRV component. */
    hrvMetric: text("hrv_metric", { enum: ["rmssd", "sdnn"] }),
    computedAt: timestamp("computed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("daily_metrics_user_date_uq").on(t.userId, t.date)]
);

export const chatThreads = pgTable(
  "chat_threads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title"),
    // System threads: 'morning' holds the daily proactive coach insight.
    kind: text("kind", {
      enum: ["chat", "morning", "weekly", "debrief", "monthly"],
    })
      .notNull()
      .default("chat"),
    // Ghost threads: auto-purged by the scheduler 24h after last activity.
    ephemeral: boolean("ephemeral").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  // v0.20 perf pass: every other per-user table in this schema carries a
  // userId-scoped index (wellness_daily, activities, daily_metrics,
  // coach_memories, ...) — this one was missing it. Queried by (userId, kind)
  // on the dashboard's cold-load path twice (morning insight + weekly
  // review lookup) and by userId alone on the coach thread list; today's
  // table is small enough that Postgres prefers a seq scan regardless (see
  // docs/perf-pass-2026-07.md), but chat threads accumulate per
  // conversation with no cap, so this is the same forward-looking bet the
  // existing indexes already made at similar table sizes.
  (t) => [index("chat_threads_user_kind_idx").on(t.userId, t.kind)]
);

export const coachMemories = pgTable(
  "coach_memories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: text("category", {
      enum: ["goal", "injury", "race", "preference", "fact"],
    }).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("coach_memories_user_idx").on(t.userId)]
);

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    threadId: uuid("thread_id")
      .notNull()
      .references(() => chatThreads.id, { onDelete: "cascade" }),
    role: text("role", {
      enum: ["user", "assistant", "system", "tool"],
    }).notNull(),
    content: text("content").notNull(),
    toolCalls: jsonb("tool_calls"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    // v0.23 coach inbox: when the athlete opened this item. Only ever set on
    // coach-authored messages in system threads (morning / weekly / debrief /
    // monthly) — chat replies are read as they're written. Null means unread,
    // which is also the honest answer for every message that predates the
    // inbox: nothing claims they were seen.
    readAt: timestamp("read_at", { withTimezone: true }),
    // v0.15 recall FTS. 'simple' config: mixed Dutch/English conversations —
    // language stemming would mangle one of them; exact tokens are never wrong.
    search: tsvector("search").generatedAlwaysAs(
      (): SQL => sql`to_tsvector('simple', coalesce(content, ''))`
    ),
  },
  (t) => [
    index("chat_messages_thread_idx").on(t.threadId, t.createdAt),
    index("chat_messages_search_idx").using("gin", t.search),
  ]
);

export const apiTokens = pgTable("api_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(), // sha256; plaintext shown once
  lookupPrefix: text("lookup_prefix").notNull(), // first 8 chars of hex hash for fast lookup
  label: text("label").notNull(),
  scopes: text("scopes").notNull().default("read"), // pipe-separated: "read" | "read|write:wellness"
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const llmSettings = pgTable("llm_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })
    .unique(),
  providerType: text("provider_type", {
    enum: ["anthropic", "openai_compatible"],
  }).notNull(),
  baseUrl: text("base_url"), // required for openai_compatible
  encryptedApiKey: text("encrypted_api_key"),
  model: text("model").notNull(),
  // Thinking modes: per-message quick/deep model slots; `model` stays as
  // the legacy fallback (mirrors modelDeep on save).
  modelQuick: text("model_quick"),
  modelDeep: text("model_deep"),
  defaultMode: text("default_mode", { enum: ["quick", "deep"] })
    .notNull()
    .default("deep"),
  coachPersonality: text("coach_personality", {
    enum: ["analytical", "encouraging", "direct"],
  })
    .notNull()
    .default("encouraging"),
  // Pinned reply language (code from SUPPORTED_COACH_LANGUAGES in
  // coach-persona.ts); "auto" = match the athlete's own language per
  // message. Plain text, not a DB enum — the list is long and will grow,
  // validated at the application layer instead (coach-actions.ts).
  coachLanguage: text("coach_language").notNull().default("auto"),
  // The interface language this athlete last used ("en" | "nl"), kept so
  // that "auto" above has something to go by when the coach writes without
  // a message to mirror: the morning brief, the weekly review, a debrief.
  // The interface itself still reads its language from the cookie; this is
  // only a copy (src/lib/i18n/remember.ts). Null until first seen.
  uiLocale: text("ui_locale"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const syncJobs = pgTable(
  "sync_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider", {
      enum: ["intervals_icu", "strava", "whoop", "oura", "withings"],
    }).notNull(),
    kind: text("kind", { enum: ["backfill", "incremental", "compute_metrics"] })
      .notNull()
      .default("incremental"),
    runAfter: timestamp("run_after", { withTimezone: true })
      .notNull()
      .defaultNow(),
    status: text("status", {
      enum: ["pending", "running", "done", "failed"],
    })
      .notNull()
      .default("pending"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("sync_jobs_due_idx").on(t.status, t.runAfter)]
);

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const notificationPrefs = pgTable("notification_prefs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  morningPushEnabled: boolean("morning_push_enabled").notNull().default(true),
  lastMorningPushDate: date("last_morning_push_date"),
  // 0=Sun..6=Sat. Sunday evening since v0.140.0: the review is worth more
  // while the week it describes is still the week, and it is when the athlete
  // plans the next one. Monday 07:00 also made the review the only thing that
  // rolled the week over, so a Monday-morning athlete met last week's plan
  // until it ran — see runWeekRollovers, which took that job off it.
  weeklyReviewDay: smallint("weekly_review_day").notNull().default(0),
  weeklyReviewHour: smallint("weekly_review_hour").notNull().default(18),
  // v0.6: opt-in Strava auto-describe (write-back of intervals.icu metrics).
  autoDescribeStrava: boolean("auto_describe_strava").notNull().default(false),
  // v0.6.2: null = every field (v0.6 output); object = explicit allowlist.
  stravaDescriptionFields: jsonb(
    "strava_description_fields"
  ).$type<DescriptionFields>(),
  // v0.15 post-ride loop: the loop's kill switch, and its opt-in push.
  rideDebriefsEnabled: boolean("ride_debriefs_enabled").notNull().default(true),
  debriefPushEnabled: boolean("debrief_push_enabled").notNull().default(false),
});

/**
 * v0.9.0 — per-user body/sleep preferences.
 *
 * Separate from notificationPrefs, which has drifted into a junk drawer
 * (autoDescribeStrava lives there). These are not notifications.
 */
export const bodyPrefs = pgTable("body_prefs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  // null = not set. Deliberately no default: a guessed wake time would put an
  // invented bedtime on the dashboard, which is what v0.9.0 removes.
  wakeTime: text("wake_time"), // "HH:MM" local
  sleepNeedSecs: integer("sleep_need_secs").notNull().default(28800), // 8h
  // v0.10 Honest Load: athlete thresholds for the native load engine.
  // null = not set; the engine degrades to its duration fallback.
  maxHr: integer("max_hr"),
  ftpWatts: integer("ftp_watts"),
  /**
   * v0.118: the indoor/trainer FTP, distinct from the outdoor one above.
   * null = not set. Used ONLY as a fallback anchor when ftpWatts is null —
   * races have no indoor concept in this app, so this can never mean "use it
   * for race day" directly. See docs/specs/2026-08-24-indoor-ftp-design.md.
   */
  ftpWattsIndoor: integer("ftp_watts_indoor"),
  /**
   * v0.46: the running anchor, the exact analogue of ftpWatts. Seconds per
   * kilometre at threshold — roughly one-hour race pace by definition, which
   * is what makes it a Riegel reference performance with no second input.
   * null = derive from history (Low confidence), then refuse.
   */
  thresholdPaceSecPerKm: integer("threshold_pace_sec_per_km"),
  /**
   * v0.134: when the athlete said "not now" to the anchor prompt on Today.
   * null = never asked, or asked and not yet answered.
   *
   * Lives on this row rather than in a table of its own because the state is
   * about THIS ROW's own emptiness. A timestamp rather than a boolean
   * because it costs the same and answers "when" for free.
   *
   * Dismissing removes the NAG, never the INFORMATION: the settings badge
   * keeps naming the gap and every Low-confidence "Set it" link keeps
   * working. See src/lib/anchors-needed.ts.
   *
   * CONSEQUENCE, recorded because a production count was run the day before
   * this landed: dismissing CREATES a body_prefs row, so row existence stops
   * meaning "has set something". Any future count of who has anchors must
   * read the anchor columns, not `select count(*) from body_prefs`.
   */
  anchorPromptDismissedAt: timestamp("anchor_prompt_dismissed_at", {
    withTimezone: true,
  }),
  /**
   * v0.119: per-lift one-rep maxima, in kilograms. null = not set, which
   * makes that ONE lift refuse a load target — the other lifts in the same
   * session still prescribe normally. The resistance-training analogue of
   * ftpWatts/thresholdPaceSecPerKm: an athlete-set anchor, never derived.
   * See docs/specs/2026-08-24-strength-training-design.md.
   */
  squatOneRmKg: integer("squat_one_rm_kg"),
  benchOneRmKg: integer("bench_one_rm_kg"),
  deadliftOneRmKg: integer("deadlift_one_rm_kg"),
  overheadPressOneRmKg: integer("overhead_press_one_rm_kg"),
  // v0.13 Deep Biology: enables the biological-age estimate. null = not set
  // (bio-age reports "insufficient inputs" listing this among what's missing).
  birthYear: integer("birth_year"),
  /** Manual athlete-level override; null = use the computed level. */
  levelOverride: text("level_override"),
});

/**
 * v0.20 — per-user "usual" journal defaults. A dedicated table rather than
 * another field on notificationPrefs or bodyPrefs: this isn't a notification
 * and it isn't body/sleep data, and piling it onto either would repeat the
 * exact junk-drawer drift bodyPrefs's own comment above was written to call
 * out and avoid.
 *
 * Behavioural only, by design: this stores the athlete's usual *behavior
 * tags* (☕ caffeine, 💧 hydration, etc. — see BEHAVIOR_TAGS in
 * journal-form.tsx), never mood, day flags, or the energy/soreness/stress
 * sliders. Day flags mean "this day is unusual" (v0.7 Score Integrity), so a
 * default that pre-flags every day as unusual would invert their purpose.
 * The sliders are covered by v0.7's honest-subjective-input guarantee, which
 * this table must never interact with.
 */
export const journalPrefs = pgTable("journal_prefs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  // null = the athlete has never opted in to a "usual" set. Deliberately no
  // default: pre-checking a tag nobody chose would be the same fabrication
  // v0.7 banned for sliders, just moved to a different field.
  usualBehaviorTags: jsonb("usual_behavior_tags").$type<string[]>(),
});

// v0.66 Phase 2b: local-only record of which surfaces get opened, so the IA
// decision rests on evidence rather than recall. Counts only — no timings, no
// event stream. `surface` is a closed union from src/lib/telemetry.ts, never a
// raw pathname: dynamic segments like /activity/[id] would make it unbounded.
export const surfaceViews = pgTable(
  "surface_views",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    surface: text("surface").notNull(),
    day: text("day").notNull(), // local calendar day, "YYYY-MM-DD"
    count: integer("count").notNull().default(0),
  },
  (t) => [
    uniqueIndex("surface_views_user_surface_day_uq").on(
      t.userId,
      t.surface,
      t.day
    ),
  ]
);

/**
 * v0.13 Deep Biology — extracted/entered blood biomarkers. Nothing lands
 * here unconfirmed: LLM-extracted rows carry a per-value `confidence` and
 * pass a human review screen before insert.
 */
export const biomarkers = pgTable(
  "biomarkers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(), // canonical slug, e.g. ldl_cholesterol
    displayName: text("display_name").notNull(),
    category: text("category", {
      enum: [
        "lipids",
        "metabolic",
        "hematology",
        "hormones",
        "vitamins",
        "organ",
        "other",
      ],
    })
      .notNull()
      .default("other"),
    value: real("value").notNull(),
    unit: text("unit"),
    measuredAt: date("measured_at").notNull(),
    source: text("source", {
      enum: ["blood_test", "manual", "withings"],
    }).notNull(),
    // 0-1 for LLM-extracted values; null for manual entry.
    confidence: real("confidence"),
    rawLabel: text("raw_label"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("biomarkers_user_name_date_uq").on(
      t.userId,
      t.name,
      t.measuredAt
    ),
    index("biomarkers_user_name_idx").on(t.userId, t.name),
  ]
);

// ── v0.15 The Coach Remembers ───────────────────────────────────────────────

/** One row per LLM call. Tokens, never cost estimates (BYO endpoints make
 * pricing unknowable). Providers that omit usage produce no row at all. */
export const llmUsage = pgTable(
  "llm_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    model: text("model").notNull(),
    slot: text("slot", { enum: ["quick", "deep"] }).notNull(),
    purpose: text("purpose", {
      enum: [
        "chat",
        "morning",
        "weekly",
        "monthly",
        "ride_review",
        "race_debrief",
        "health_extract",
      ],
    }).notNull(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("llm_usage_user_created_idx").on(t.userId, t.createdAt)]
);

// Instance-level key/value config (e.g. auto-generated VAPID keys; secret
// values stored encrypted via lib/crypto).
export const appConfig = pgTable("app_config", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * v0.4c — cached athlete-level curves/best-efforts fetched precomputed from
 * intervals.icu (6 h TTL in src/lib/athlete-curves.ts; stale-if-error).
 * `params` is the canonicalized query string, e.g. "days=90".
 */
export const athleteCurves = pgTable(
  "athlete_curves",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["power", "pace", "best_efforts"] }).notNull(),
    params: text("params").notNull(),
    data: jsonb("data").notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("athlete_curves_user_kind_params_uq").on(
      t.userId,
      t.kind,
      t.params
    ),
  ]
);

// ── v0.5d Training Plan Generation ──────────────────────────────────────────

export const trainingPlans = pgTable(
  "training_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    raceType: text("race_type").notNull(),
    raceDate: date("race_date").notNull(),
    startDate: date("start_date").notNull(),
    weeksTotal: smallint("weeks_total").notNull(),
    currentWeek: smallint("current_week").notNull().default(1),
    targetCtl: real("target_ctl"),
    startingCtl: real("starting_ctl"),
    status: text("status", {
      enum: ["draft", "active", "completed", "archived"],
    })
      .notNull()
      .default("active"),
    constraints: jsonb("constraints"),
    raceId: uuid("race_id").references(() => races.id, {
      onDelete: "set null",
    }),
    // raceId/raceDate are the plan's FINAL target. On a two-A-race plan that
    // is the SECOND race, and the columns below name the first. Read the
    // pairing through planRaceTargets() (src/lib/plan-targets.ts), never by
    // picking one of these columns directly -- `raceDate` alone will silently
    // give you the wrong race on a two-race plan. 43 sites read these.
    firstRaceId: uuid("first_race_id").references(() => races.id, {
      onDelete: "set null",
    }),
    firstRaceDate: date("first_race_date"),
    firstRaceType: text("first_race_type"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("training_plans_user_status_idx").on(t.userId, t.status)]
);

export const trainingBlocks = pgTable(
  "training_blocks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => trainingPlans.id, { onDelete: "cascade" }),
    weekNumber: smallint("week_number").notNull(),
    phase: text("phase", {
      enum: ["base", "build", "peak", "taper", "recovery"],
    }).notNull(),
    // Authority ONLY until this week number materializes (a weekPlans row
    // exists for it) — periodize() recomputes it fresh on every rollover
    // and never reads a stored value back, so editing this row does not
    // reshape an already-open week. Once materialized, weekPlans.
    // effectiveTarget below is authoritative instead. Read either through
    // weekTargetLoad() (week-plan/volume.ts), never directly — see
    // docs/specs/2026-08-10-week-target-load-ownership-design.md.
    targetLoadTotal: real("target_load_total"),
    targetSessions: smallint("target_sessions"),
    workouts: jsonb("workouts").notNull(),
    actualLoad: real("actual_load"),
    actualSessions: smallint("actual_sessions"),
    adherencePct: real("adherence_pct"),
    notes: text("notes"),
  },
  (t) => [
    uniqueIndex("training_blocks_plan_week_uq").on(t.planId, t.weekNumber),
  ]
);

// ── v0.14 Race Ready ────────────────────────────────────────────────────────

export const races = pgTable(
  "races",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    raceType: text("race_type").notNull(),
    sport: text("sport", { enum: ["Bike", "Run", "Triathlon"] }).notNull(),
    date: date("date").notNull(),
    priority: text("priority", { enum: ["A", "B", "C"] }).notNull(),
    status: text("status", { enum: ["upcoming", "completed", "skipped"] })
      .notNull()
      .default("upcoming"),
    goalNote: text("goal_note"),
    /** Days the event runs over. 1 = a normal single-day race. */
    eventDays: integer("event_days").notNull().default(1),
    /** TOTAL distance across all days. null = demand not computable. */
    distanceKm: real("distance_km"),
    /** TOTAL elevation gain across all days. */
    elevationM: integer("elevation_m"),
    /** Athlete's own weekly-hours figure; wins over the computed one. */
    demandHoursOverride: real("demand_hours_override"),
    /**
     * v0.46: the athlete's own figure for how long THE EVENT takes them.
     * Distinct from demandHoursOverride, which is how long a training WEEK
     * should be. This one enters the model where a computed totalHours would,
     * so it flows through the event-to-weekly ratio; that one is applied after
     * the ratio. Set → no anchor is needed and no leg pricing is attempted.
     */
    expectedFinishHours: real("expected_finish_hours"),
    resultActivityId: uuid("result_activity_id").references(
      () => activities.id,
      { onDelete: "set null" }
    ),
    debriefedAt: timestamp("debriefed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("races_user_date_name_uq").on(t.userId, t.date, t.name),
    index("races_user_status_date_idx").on(t.userId, t.status, t.date),
  ]
);

/**
 * Per-day detail for a multi-day event. Optional: without stages the demand
 * model treats every day as the average day. With them it also learns the
 * QUEEN STAGE — the hardest single day — which sets the longest-ride target.
 */
export const raceStages = pgTable(
  "race_stages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    raceId: uuid("race_id")
      .notNull()
      .references(() => races.id, { onDelete: "cascade" }),
    dayNumber: integer("day_number").notNull(),
    distanceKm: real("distance_km"),
    elevationM: integer("elevation_m"),
    name: text("name"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("race_stages_race_day_uq").on(t.raceId, t.dayNumber)]
);

// ── v0.9.2 Adaptive Week ─────────────────────────────────────────────────────

export const weekPlans = pgTable(
  "week_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: uuid("plan_id")
      .notNull()
      .references(() => trainingPlans.id, { onDelete: "cascade" }),
    weekStart: date("week_start").notNull(),
    skeletonWeek: smallint("skeleton_week").notNull(),
    days: jsonb("days").notNull(),
    status: text("status", { enum: ["open", "closed"] })
      .notNull()
      .default("open"),
    // v0.14 Race Ready fix: materializeWeek's effectiveLoad (post-taper,
    // post-hours-budget) — the week's *actual* target once taper reshaping
    // and availability clamp it, distinct from trainingBlocks.targetLoadTotal
    // which stays the un-tapered skeleton value. null on rows written before
    // this column existed and on rows the adaptive engines never touch.
    // Authoritative once set — the cache/authority split and the shared
    // weekTargetLoad() read path are documented in
    // docs/specs/2026-08-10-week-target-load-ownership-design.md.
    effectiveTarget: real("effective_target"),
    // The week's total planned minutes as materialized, from plannedMins().
    // Written once and never updated, so `effective_target / materialized_mins`
    // is the load-per-minute rate the week was built at. null on rows written
    // before this column existed; readers fall back to their prior behaviour.
    materializedMins: integer("materialized_mins"),
    // Set when the athlete confirms the week's availability — even without
    // changing anything. The weekly prompt fires only while this is null,
    // so confirming an unchanged week silences it.
    availabilityConfirmedAt: timestamp("availability_confirmed_at", {
      withTimezone: true,
    }),
    // Set when the weekly "confirm your availability" nudge is actually
    // pushed for this week. The window guard alone is not enough: the
    // scheduler re-runs daily, so an athlete who never confirms would be
    // nudged on every day of the window. One row per user-week makes this
    // the at-most-once-per-week record.
    availabilityPromptedAt: timestamp("availability_prompted_at", {
      withTimezone: true,
    }),
    // Set when the Sunday nudge about the NEXT week is pushed (v0.123). It
    // lives on the OPEN week's row rather than next week's, because next week
    // has no row yet on the Sunday the nudge fires — rows are written when a
    // week is materialized, on its own Monday. The open week's row is the
    // only per-week record that exists at that moment, and it is exactly as
    // at-most-once as availability_prompted_at is for its own week.
    nextWeekPromptedAt: timestamp("next_week_prompted_at", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("week_plans_user_week_uq").on(t.userId, t.weekStart),
    index("week_plans_user_status_idx").on(t.userId, t.status),
  ]
);

/**
 * The athlete's standard week: one row per weekday (Monday = 0). `blocks`
 * is an AvailabilityBlock[] (src/lib/availability/types.ts).
 */
export const availabilityDefaults = pgTable(
  "availability_defaults",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    weekday: smallint("weekday").notNull(), // 0 = Monday
    blocks: jsonb("blocks").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("availability_defaults_user_weekday_uq").on(
      t.userId,
      t.weekday
    ),
  ]
);

/**
 * Date-specific availability. A row here replaces that date's weekday
 * default entirely — including `blocks: []`, which means "unavailable".
 * Kept in its own table so that editing a default can never disturb a
 * pinned date (see resolveDay).
 */
export const availabilityOverrides = pgTable(
  "availability_overrides",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    blocks: jsonb("blocks").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("availability_overrides_user_date_uq").on(t.userId, t.date),
  ]
);

export const planAdjustments = pgTable(
  "plan_adjustments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    weekPlanId: uuid("week_plan_id")
      .notNull()
      .references(() => weekPlans.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    // A plain text column with a TYPE-level enum, not a Postgres enum type
    // and with no CHECK constraint (see drizzle/0012). Adding a member is
    // therefore a type change and needs no migration — which is the only
    // reason "athlete_choice"/"kept" could ship without one.
    trigger: text("trigger", {
      enum: [
        "low_readiness",
        "no_time",
        "missed_workout",
        "availability_change",
        "weekly_rollover",
        "race",
        "athlete_choice",
      ],
    }).notNull(),
    action: text("action", {
      enum: [
        "scaled",
        "moved",
        "swapped",
        "dropped",
        "redistributed",
        "added",
        "kept",
      ],
    }).notNull(),
    before: jsonb("before"),
    after: jsonb("after"),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("plan_adjustments_week_idx").on(t.weekPlanId, t.date)]
);

// ── v0.18 Security Hardening ──────────────────────────────────────────────

export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Nullable: a failed login has no authenticated user.
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  event: text("event", {
    enum: [
      "login_success",
      "login_fail",
      "token_created",
      "token_revoked",
      "connection_added",
      "connection_revoked",
      "webhook_created",
      "webhook_revoked",
      "session_revoked",
      "session_revoked_others",
      // Operational, not security — kept out of the owner's security view.
      // See AuditEvent in src/lib/audit.ts, which this list must mirror.
      "push_sent",
    ],
  }).notNull(),
  ip: text("ip"),
  userAgent: text("user_agent"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ── v0.20 Outbound Webhooks ──────────────────────────────────────────────────

/**
 * Signed HTTP POSTs to a user-configured URL on key events (readiness
 * computed, band changed, backup completed) — lets a self-hoster wire
 * Recover into Home Assistant, ntfy, or anything else listening. See
 * lib/webhooks/dispatch.ts.
 *
 * `encryptedSecret` is AES-256-GCM at rest (lib/crypto, same treatment as
 * connections.encryptedAccessToken) — it signs every delivery via
 * HMAC-SHA256 and must never appear in a list/read response after creation
 * (the plaintext is shown once, like api_tokens.tokenHash).
 */
export const webhookSubscriptions = pgTable(
  "webhook_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    encryptedSecret: text("encrypted_secret").notNull(),
    // "readiness_computed" | "band_changed" | "backup_completed" — kept
    // loose (not a DB enum) matching the jsonb list-column convention used
    // elsewhere (e.g. journalPrefs.usualBehaviorTags) rather than a native
    // pg text[], which nothing else in this schema uses.
    events: jsonb("events").$type<string[]>().notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("webhook_subscriptions_user_idx").on(t.userId)]
);

/** One row per dispatch (cumulative attempts), not one row per retry. */
export const webhookDeliveries = pgTable(
  "webhook_deliveries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subscriptionId: uuid("subscription_id")
      .notNull()
      .references(() => webhookSubscriptions.id, { onDelete: "cascade" }),
    event: text("event", {
      enum: ["readiness_computed", "band_changed", "backup_completed"],
    }).notNull(),
    status: text("status", { enum: ["success", "failed"] }).notNull(),
    attempts: integer("attempts").notNull(),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("webhook_deliveries_subscription_idx").on(
      t.subscriptionId,
      t.createdAt
    ),
  ]
);
