import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core";
import { nowDateTime } from "../lib/date";

// 全テーブル共通カラム
const baseColumns = {
  version: integer("version").notNull().default(0),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now', '+9 hours'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now', '+9 hours'))`)
    .$onUpdate(nowDateTime),
};

// ---------------------------------------------------------------------------
// users
// ---------------------------------------------------------------------------

/** [TRANSACTION] ユーザー */
export const users = sqliteTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  auth0Id: text("auth0_id").notNull().unique(),
  email: text("email").notNull().unique(),
  emailForwardToken: text("email_forward_token").unique(),
  ...baseColumns,
});

// ---------------------------------------------------------------------------
// accounts
// ---------------------------------------------------------------------------

export const ACCOUNT_TYPES = [
  "BANK",
  "CREDIT",
  "MANUAL",
  "UNCATEGORIZED",
] as const;

/** [MASTER] 口座種別 */
export const accountTypes = sqliteTable("account_types", {
  accountType: text("account_type", { enum: ACCOUNT_TYPES }).primaryKey(),
  accountTypeName: text("account_type_name").notNull(),
  sortOrder: integer("sort_order").notNull(),
  ...baseColumns,
});

/** [MASTER] 口座テンプレート */
export const accountTemplates = sqliteTable("account_templates", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountType: text("account_type", { enum: ACCOUNT_TYPES })
    .notNull()
    .references(() => accountTypes.accountType),
  accountName: text("account_name").notNull().unique(),
  ...baseColumns,
});

/** [TRANSACTION] 口座 */
export const accounts = sqliteTable(
  "accounts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    accountType: text("account_type", { enum: ACCOUNT_TYPES })
      .notNull()
      .references(() => accountTypes.accountType),
    accountTemplateId: integer("account_template_id").references(
      () => accountTemplates.id,
    ),
    accountName: text("account_name").notNull(),
    closingDay: integer("closing_day"),
    ...baseColumns,
  },
  (t) => [unique().on(t.userId, t.accountName)],
);

// ---------------------------------------------------------------------------
// categories
// ---------------------------------------------------------------------------

/** [MASTER] カテゴリー種別 */
export const categoryTypes = sqliteTable("category_types", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  categoryTypeName: text("category_type_name").notNull(),
  sortOrder: integer("sort_order").notNull(),
  isIncome: integer("is_income", { mode: "boolean" }).notNull(),
  ...baseColumns,
});

/** [TRANSACTION] カテゴリー（user_id が NULL ならシステム共通） */
export const categories = sqliteTable(
  "categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    categoryTypeId: integer("category_type_id")
      .notNull()
      .references(() => categoryTypes.id, { onDelete: "cascade" }),
    categoryName: text("category_name").notNull(),
    sortOrder: integer("sort_order").notNull(),
    ...baseColumns,
  },
  (t) => [
    index("idx_categories_user_id").on(t.userId),
    index("idx_categories_category_type_id").on(t.categoryTypeId),
  ],
);

/** [TRANSACTION] カテゴリー自動振り分けルール（user_id が NULL ならシステム共通） */
export const categoryMappings = sqliteTable(
  "category_mappings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "cascade",
    }),
    keyword: text("keyword").notNull(),
    ...baseColumns,
  },
  (t) => [
    index("idx_category_mappings_user_id").on(t.userId),
    index("idx_category_mappings_category_id").on(t.categoryId),
  ],
);

// ---------------------------------------------------------------------------
// transactions
// ---------------------------------------------------------------------------

/** 取引種別（通常・振替・帳尻） */
export const TRANSACTION_TYPES = ["NORMAL", "TRANSFER", "ADJUSTMENT"] as const;
/** 取引方向（IN: 入金, OUT: 出金） */
export const DIRECTIONS = ["IN", "OUT"] as const;

/** [TRANSACTION] 振替の組を表す */
export const transfers = sqliteTable("transfers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ...baseColumns,
});

/** [TRANSACTION] 入出金記録 */
export const transactions = sqliteTable(
  "transactions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    accountId: integer("account_id")
      .notNull()
      .references(() => accounts.id),
    transactionType: text("transaction_type", {
      enum: TRANSACTION_TYPES,
    }).notNull(),
    direction: text("direction", { enum: DIRECTIONS }).notNull(),
    transactionName: text("transaction_name").notNull(),
    amount: integer("amount").notNull(),
    transactionAt: text("transaction_at").notNull(),
    description: text("description"),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    transferId: integer("transfer_id").references(() => transfers.id),
    isAggregated: integer("is_aggregated", { mode: "boolean" }).notNull(),
    isConfirmed: integer("is_confirmed", { mode: "boolean" }).notNull(),
    isRead: integer("is_read", { mode: "boolean" }).notNull().default(true),
    isDeletable: integer("is_deletable", { mode: "boolean" })
      .notNull()
      .default(true),
    ...baseColumns,
  },
  (t) => [
    index("idx_transactions_user_id_transaction_at").on(
      t.userId,
      t.transactionAt,
    ),
    index("idx_transactions_account_id").on(t.accountId),
    index("idx_transactions_category_id").on(t.categoryId),
    index("idx_transactions_transfer_id").on(t.transferId),
    /** 金額は正の整数 */
    check("chk_transactions_amount", sql`${t.amount} > 0`),
    check(
      "chk_transactions_transaction_type",
      sql`${t.transactionType} IN ('NORMAL', 'TRANSFER', 'ADJUSTMENT')`,
    ),
    check("chk_transactions_direction", sql`${t.direction} IN ('IN', 'OUT')`),
    /** 振替の場合は transfer_id が必須、それ以外は NULL */
    check(
      "chk_transactions_transaction_type_transfer_id",
      sql`(${t.transactionType} = 'TRANSFER' AND ${t.transferId} IS NOT NULL)
        OR (${t.transactionType} IN ('NORMAL', 'ADJUSTMENT') AND ${t.transferId} IS NULL)`,
    ),
  ],
);

// ---------------------------------------------------------------------------
// email
// ---------------------------------------------------------------------------

/** メール自動転送設定の確認コード（Gmail 転送確認メール等） */
export const emailForwardingConfirmations = sqliteTable(
  "email_forwarding_confirmations",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id),
    fromAddress: text("from_address").notNull(),
    subject: text("subject"),
    bodyText: text("body_text"),
    receivedAt: text("received_at").notNull(),
    ...baseColumns,
  },
);

/** カード明細メール取込みの重複防止ログ */
export const emailImportLogs = sqliteTable(
  "email_import_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    messageId: text("message_id").notNull(),
    receivedAt: text("received_at").notNull(),
    ...baseColumns,
  },
  (t) => [unique().on(t.userId, t.messageId)],
);
