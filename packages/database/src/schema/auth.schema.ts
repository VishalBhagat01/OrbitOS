import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { users } from "./user.schema";

export const refreshTokenStatusEnum = pgEnum("refresh_token_status", [
  "active",
  "revoked",
  "replaced",
]);

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    tokenHash: varchar("token_hash", { length: 255 }).notNull(),

    familyId: uuid("family_id").notNull(),

    status: refreshTokenStatusEnum("status")
      .default("active")
      .notNull(),

    deviceInfo: varchar("device_info", { length: 255 }),

    ipAddress: varchar("ip_address", { length: 45 }),

    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }).notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),

    replacedAt: timestamp("replaced_at", {
      withTimezone: true,
    }),
  },
  (table) => [
    uniqueIndex("refresh_tokens_token_hash_idx").on(table.tokenHash),
    index("refresh_tokens_user_family_idx").on(table.userId, table.familyId),
    index("refresh_tokens_user_status_idx").on(table.userId, table.status),
  ]
);

export const userMfa = pgTable(
  "user_mfa",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    secretEncrypted: text("secret_encrypted").notNull(),

    iv: varchar("iv", { length: 64 }).notNull(),

    tag: varchar("tag", { length: 64 }).notNull(),

    isVerified: boolean("is_verified")
      .default(false)
      .notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("user_mfa_user_id_idx").on(table.userId),
  ]
);

export const mfaBackupCodes = pgTable(
  "mfa_backup_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    codeHash: varchar("code_hash", { length: 255 }).notNull(),

    isUsed: boolean("is_used")
      .default(false)
      .notNull(),

    usedAt: timestamp("used_at", {
      withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
  },
  (table) => [
    index("mfa_backup_codes_user_used_idx").on(table.userId, table.isUsed),
  ]
);

export const userSessions = pgTable(
  "user_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    sessionTokenHash: varchar("session_token_hash", {
      length: 255,
    }).notNull(),

    ipAddress: varchar("ip_address", { length: 45 }),

    userAgent: varchar("user_agent", { length: 255 }),

    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }).notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),

    revokedAt: timestamp("revoked_at", {
      withTimezone: true,
    }),
  },
  (table) => [
    uniqueIndex("user_sessions_token_hash_idx").on(table.sessionTokenHash),
    index("user_sessions_user_id_idx").on(table.userId),
  ]
);

