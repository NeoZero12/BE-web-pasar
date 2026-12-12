import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import mysql from "mysql2/promise";
import type { Connection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { config } from "./config";
import type { ListOptions } from "./validation/list-query";

export interface DataRecord {
	id: string;
	createdAt: string;
	updatedAt: string;
	[key: string]: unknown;
}

export type AdminRole = "super_admin" | "admin";

export interface AdminAccount {
	id: string;
	name: string;
	email: string;
	passwordHash: string;
	role: AdminRole;
}

export type PublicAdminAccount = Omit<AdminAccount, "passwordHash">;

interface StoredRow extends RowDataPacket {
	id: string;
	collection_name: string;
	owner_admin_email: string | null;
	payload: unknown;
	created_at: Date | string;
	updated_at: Date | string;
}

interface DomainStoredRow extends RowDataPacket {
	id: string;
	payload: unknown;
	created_at: Date | string;
	updated_at: Date | string;
}

type CollectionSchema = {
	columns: Record<string, string>;
};

type AdminDataAccess = { email: string; role: AdminRole };

export interface ListPage<T> {
	data: T[];
	pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface TodoRecord {
	id: number;
	user_id: string;
	task: string;
	is_completed: boolean;
	created_at: string;
	updated_at: string;
}

type TodoStoredRow = RowDataPacket & {
	id: number | string;
	user_id: string;
	task: string;
	is_completed: number | boolean;
	created_at: Date | string;
	updated_at: Date | string;
};

export type FirebaseSyncOperation = "upsert" | "delete";

export interface FirebaseSyncEvent {
	id: string;
	collectionName: string;
	documentId: string;
	operation: FirebaseSyncOperation;
	payload: Record<string, unknown> | null;
	attempts: number;
}

const firebaseSyncCollections = [
	"flowers",
	"birds",
	"fish",
	"pets",
	"supplies",
	"promos",
	"stalls",
	"community_posts",
	"market_locations",
] as const;
const firebaseSyncCollectionSet = new Set<string>(firebaseSyncCollections);
const publicAppCollectionSet = new Set<string>([
	"flowers",
	"birds",
	"fish",
	"pets",
	"supplies",
	"promos",
	"stalls",
	"community_posts",
	"market_locations",
]);
const publicAppFields: Record<string, ReadonlySet<string>> = {
	flowers: new Set(["name", "category", "price", "stock", "status", "description", "imageUrl", "stallId", "stallNumber"]),
	birds: new Set(["name", "species", "category", "price", "stock", "status", "description", "imageUrl", "stallId", "stallNumber"]),
	fish: new Set(["name", "species", "category", "price", "stock", "status", "description", "imageUrl", "stallId", "stallNumber"]),
	pets: new Set(["name", "species", "category", "price", "stock", "status", "description", "imageUrl", "stallId", "stallNumber"]),
	supplies: new Set(["name", "category", "price", "stock", "unit", "status", "description", "imageUrl", "stallId", "stallNumber"]),
	promos: new Set(["name", "description", "discountPercent", "startDate", "endDate", "terms", "status", "imageUrl"]),
	stalls: new Set(["category", "number", "name", "photoUrl", "status", "zone", "count", "productCount", "stallNumber", "detail", "description", "imageUrl", "products"]),
	community_posts: new Set(["title", "author", "category", "content", "status", "imageUrl", "createdAt", "updatedAt"]),
	market_locations: new Set(["name", "sector", "category", "latitude", "longitude", "description", "status"]),
};
const searchableLegacyFields = [
	"name", "title", "category", "description", "content", "author", "email",
	"number", "zone", "sku", "species", "sector",
] as const;

export function isPublicAppCollection(collection: string): boolean {
	return publicAppCollectionSet.has(collection);
}

function isPublicAppRecord(record: DataRecord): boolean {
	if (record.isActive === false || record.active === false || record.enabled === false) return false;
	const status = typeof record.status === "string" ? record.status.trim().toLocaleLowerCase("id-ID") : "";
	return status === "" || status === "aktif" || status === "active" || status === "published";
}

function toPublicAppRecord(collection: string, record: DataRecord): DataRecord {
	const publicRecord: DataRecord = {
		id: record.id,
		createdAt: record.createdAt,
		updatedAt: record.updatedAt,
	};
	for (const field of publicAppFields[collection] ?? []) {
		if (field in record) publicRecord[field] = record[field];
	}
	return publicRecord;
}

// These collections back the catalog, inventory, account, community, map, and settings pages.
const collectionSchemas: Record<string, CollectionSchema> = {
	flowers: {
		columns: {
			name: "VARCHAR(255)", category: "VARCHAR(120)", price: "DECIMAL(14,2)",
			stock: "DECIMAL(12,3)", status: "VARCHAR(32)", description: "TEXT",
		},
	},
	birds: {
		columns: {
			name: "VARCHAR(255)", species: "VARCHAR(180)", category: "VARCHAR(120)",
			price: "DECIMAL(14,2)", stock: "DECIMAL(12,3)", status: "VARCHAR(32)", description: "TEXT",
		},
	},
	fish: {
		columns: {
			name: "VARCHAR(255)", species: "VARCHAR(180)", category: "VARCHAR(120)",
			price: "DECIMAL(14,2)", stock: "DECIMAL(12,3)", status: "VARCHAR(32)", description: "TEXT",
		},
	},
	pets: {
		columns: {
			name: "VARCHAR(255)", species: "VARCHAR(180)", category: "VARCHAR(120)",
			price: "DECIMAL(14,2)", stock: "DECIMAL(12,3)", status: "VARCHAR(32)", description: "TEXT",
		},
	},
	supplies: {
		columns: {
			name: "VARCHAR(255)", category: "VARCHAR(120)", price: "DECIMAL(14,2)",
			stock: "DECIMAL(12,3)", unit: "VARCHAR(80)", status: "VARCHAR(32)", description: "TEXT",
		},
	},
	inventory: {
		columns: {
			name: "VARCHAR(255)", sku: "VARCHAR(100)", category: "VARCHAR(120)",
			stock: "DECIMAL(12,3)", unit: "VARCHAR(80)", status: "VARCHAR(32)", description: "TEXT",
		},
	},
	users: {
		columns: {
			name: "VARCHAR(180)", email: "VARCHAR(254)", phone: "VARCHAR(40)",
			role: "VARCHAR(80)", status: "VARCHAR(32)", description: "TEXT",
		},
	},
	community_posts: {
		columns: {
			title: "VARCHAR(255)", author: "VARCHAR(180)", category: "VARCHAR(120)",
			content: "LONGTEXT", status: "VARCHAR(32)",
		},
	},
	market_locations: {
		columns: {
			name: "VARCHAR(255)", sector: "VARCHAR(120)", category: "VARCHAR(120)",
			latitude: "DECIMAL(10,7)", longitude: "DECIMAL(10,7)", description: "TEXT",
		},
	},
	admin_profiles: {
		columns: { name: "VARCHAR(120)", email: "VARCHAR(254)" },
	},
};

const pool = mysql.createPool({
	host: config.database.host,
	port: config.database.port,
	user: config.database.user,
	password: config.database.password,
	database: config.database.name,
	connectionLimit: config.database.connectionLimit,
	waitForConnections: true,
	queueLimit: 0,
	charset: "utf8mb4",
	timezone: "Z",
});

function isPlainObject(value: unknown): value is Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

function quoteIdentifier(identifier: string): string {
	if (!/^[A-Za-z0-9_]+$/.test(identifier)) {
		throw new Error("Nama tabel atau kolom tidak valid.");
	}
	return `\`${identifier}\``;
}

function validateCollectionName(collection: string): void {
	if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(collection)) {
		throw new Error("Nama koleksi tidak valid.");
	}
}

function isoDate(value: Date | string): string {
	if (value instanceof Date) return value.toISOString();
	const parsed = new Date(`${value.replace(" ", "T")}Z`);
	if (Number.isNaN(parsed.getTime())) throw new Error("Timestamp database tidak valid.");
	return parsed.toISOString();
}

function mapTodoRow(row: TodoStoredRow): TodoRecord {
	return {
		id: Number(row.id),
		user_id: String(row.user_id),
		task: String(row.task),
		is_completed: Boolean(row.is_completed),
		created_at: isoDate(row.created_at),
		updated_at: isoDate(row.updated_at),
	};
}

function parsePayload(value: unknown): Record<string, unknown> {
	const parsed: unknown = typeof value === "string" ? JSON.parse(value) : value;
	if (!isPlainObject(parsed)) throw new Error("Payload database tidak valid.");
	return parsed;
}

function mapRecord(row: DomainStoredRow): DataRecord {
	return {
		...parsePayload(row.payload),
		id: row.id,
		createdAt: isoDate(row.created_at),
		updatedAt: isoDate(row.updated_at),
	};
}

function mapLegacyRow(row: StoredRow): DataRecord {
	return mapRecord(row);
}

function payloadForStorage(record: DataRecord): string {
	const payload: Record<string, unknown> = { ...record };
	delete payload.id;
	delete payload.createdAt;
	delete payload.updatedAt;
	delete payload.owner_admin_email;
	return JSON.stringify(payload);
}

async function enqueueFirebaseSyncEvent(
	connection: Connection,
	collection: string,
	documentId: string,
	operation: FirebaseSyncOperation,
	payload: DataRecord | null,
): Promise<void> {
	if (!config.firebaseSyncEnabled || !firebaseSyncCollectionSet.has(collection)) return;
	await connection.execute(
		`INSERT INTO firebase_sync_outbox
			(collection_name, document_id, operation, payload, next_attempt_at, created_at)
		 VALUES (?, ?, ?, ?, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))`,
		[collection, documentId, operation, payload ? JSON.stringify(payload) : null],
	);
}

function ownerFilter(actor: AdminDataAccess): { sql: string; values: string[] } {
	return actor.role === "super_admin"
		? { sql: "", values: [] }
		: { sql: " AND owner_admin_email = ?", values: [actor.email] };
}

function jsonFieldExpression(field: string): string {
	if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(field)) {
		throw new Error("Kolom pencarian tidak valid.");
	}
	return `COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.${field}')), '')`;
}

function searchableFieldExpressions(collection: string): string[] {
	const schema = collectionSchemas[collection];
	if (!schema) return searchableLegacyFields.map(jsonFieldExpression);
	return Object.entries(schema.columns)
		.filter(([, type]) => /^(VARCHAR|TEXT|LONGTEXT)/i.test(type))
		.map(([field]) => `COALESCE(CAST(${quoteIdentifier(field)} AS CHAR), '')`);
}

function listSortExpression(collection: string, sort: string): string {
	if (sort === "id") return "id";
	if (sort === "createdAt" || sort === "created_at") return "created_at";
	if (sort === "updatedAt" || sort === "updated_at") return "updated_at";
	if (collectionSchemas[collection]?.columns[sort]) return quoteIdentifier(sort);
	return jsonFieldExpression(sort);
}

function listWhere(
	collection: string,
	actor: AdminDataAccess,
	options: ListOptions,
	publicOnly: boolean,
): { sql: string; values: Array<string | number> } {
	const domain = Boolean(collectionSchemas[collection]);
	const conditions = ["1 = 1"];
	const values: Array<string | number> = [];
	if (!domain) {
		conditions.push("collection_name = ?");
		values.push(collection);
	}
	const scope = ownerFilter(actor);
	if (scope.sql) {
		conditions.push(scope.sql.slice(5));
		values.push(...scope.values);
	}
	for (const [field, value] of [["category", options.category], ["status", options.status]] as const) {
		if (value === undefined) continue;
		const expression = domain && collectionSchemas[collection]?.columns[field]
			? `COALESCE(CAST(${quoteIdentifier(field)} AS CHAR), '')`
			: jsonFieldExpression(field);
		conditions.push(`LOWER(${expression}) = LOWER(?)`);
		values.push(value);
	}
	if (options.search) {
		const fields = searchableFieldExpressions(collection);
		conditions.push(`(${fields.map((field) => `${field} LIKE ?`).join(" OR ")})`);
		values.push(...fields.map(() => `%${options.search}%`));
	}
	if (publicOnly) {
		conditions.push(`LOWER(TRIM(${jsonFieldExpression("status")})) IN ('', 'aktif', 'active', 'published')`);
		for (const field of ["isActive", "active", "enabled"]) {
			conditions.push(`LOWER(${jsonFieldExpression(field)}) NOT IN ('false', '0')`);
		}
	}
	return { sql: conditions.join(" AND "), values };
}

function collectionFields(collection: string): string[] {
	return Object.keys(collectionSchemas[collection]?.columns ?? {});
}

function collectionValues(collection: string, record: DataRecord): Array<string | number | null> {
	const columns = collectionSchemas[collection]?.columns ?? {};
	return Object.entries(columns).map(([field, sqlType]) => {
		const value = record[field];
		if (value === undefined || value === null || value === "") return null;
		if (/^(DECIMAL|INT|BIGINT|FLOAT|DOUBLE)/i.test(sqlType)) {
			const numericValue = typeof value === "number" ? value : Number(value);
			return Number.isFinite(numericValue) ? numericValue : null;
		}
		if (typeof value === "string") return value;
		if (["number", "boolean"].includes(typeof value)) return String(value);
		return null;
	});
}

async function ensureDatabaseExists(): Promise<void> {
	const { host, port, user, password, name } = config.database;
	if (!/^[A-Za-z0-9_]+$/.test(name)) {
		throw new Error("DB_NAME hanya boleh berisi huruf, angka, dan garis bawah.");
	}

	let probe: Connection | undefined;
	try {
		probe = await mysql.createConnection({ host, port, user, password, database: name });
		await probe.query("SELECT 1");
		await probe.end();
		return;
	} catch (error) {
		await probe?.end().catch(() => {});
		if ((error as { code?: string }).code !== "ER_BAD_DB_ERROR") throw error;
	}

	const bootstrap = await mysql.createConnection({ host, port, user, password });
	try {
		await bootstrap.query(
			`CREATE DATABASE IF NOT EXISTS ${quoteIdentifier(name)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
		);
	} finally {
		await bootstrap.end();
	}
}

async function applySchema(): Promise<void> {
	const schemaPath = resolve(__dirname, "../database/schema.sql");
	const schema = await readFile(schemaPath, "utf8");
	for (const statement of schema.split(";").map((part) => part.trim()).filter(Boolean)) {
		await pool.query(statement);
	}
}

async function preserveLegacyUsersTable(): Promise<void> {
	const [tables] = await pool.execute<RowDataPacket[]>(
		`SELECT TABLE_NAME FROM information_schema.tables
		 WHERE table_schema = DATABASE() AND table_name IN ('users', 'users_legacy')`,
	);
	const tableNames = new Set(tables.map((row) => row.TABLE_NAME as string));
	if (!tableNames.has("users")) return;

	const [columns] = await pool.query<RowDataPacket[]>("SHOW COLUMNS FROM `users`");
	const idColumn = columns.find((column) => column.Field === "id");
	const isCurrentSchema =
		columns.some((column) => column.Field === "payload") &&
		columns.some((column) => column.Field === "created_at") &&
		columns.some((column) => column.Field === "updated_at") &&
		typeof idColumn?.Type === "string" && /^char\(36\)/i.test(idColumn.Type);
	if (isCurrentSchema) return;
	if (tableNames.has("users_legacy")) {
		throw new Error("Tabel users lama dan users_legacy sama-sama ditemukan; migrasi dihentikan agar data tidak tertimpa.");
	}

	await pool.query("RENAME TABLE `users` TO `users_legacy`");
}

async function migrateLegacyUsersTable(): Promise<void> {
	const [tables] = await pool.execute<RowDataPacket[]>(
		`SELECT TABLE_NAME FROM information_schema.tables
		 WHERE table_schema = DATABASE() AND table_name IN ('users_legacy', 'users_legacy_archive')`,
	);
	const tableNames = new Set(tables.map((row) => row.TABLE_NAME as string));
	if (!tableNames.has("users_legacy")) return;
	if (tableNames.has("users_legacy_archive")) {
		throw new Error("Tabel users_legacy_archive sudah ada; migrasi dihentikan agar data arsip tidak tertimpa.");
	}

	const [columns] = await pool.query<RowDataPacket[]>("SHOW COLUMNS FROM users_legacy");
	if (!["id", "name", "email", "created_at"].every((field) => columns.some((column) => column.Field === field))) {
		throw new Error("Struktur tabel users lama tidak sesuai untuk migrasi aman.");
	}

	await pool.query(
		`INSERT IGNORE INTO users (id, name, email, payload, created_at, updated_at)
		 SELECT CAST(id AS CHAR), name, email, JSON_OBJECT('name', name, 'email', email),
			COALESCE(created_at, UTC_TIMESTAMP(3)), COALESCE(created_at, UTC_TIMESTAMP(3))
		 FROM users_legacy`,
	);
	await pool.query("RENAME TABLE `users_legacy` TO `users_legacy_archive`");
}

async function migrateLegacyCollections(): Promise<void> {
	for (const collection of Object.keys(collectionSchemas)) {
		const [rows] = await pool.execute<StoredRow[]>(
			`SELECT id, collection_name, owner_admin_email, payload, created_at, updated_at
			 FROM \`admin_records\` WHERE collection_name = ? ORDER BY created_at ASC, id ASC`,
			[collection],
		);
		const fields = collectionFields(collection);
		const columns = ["id", ...fields, "owner_admin_email", "payload", "created_at", "updated_at"];
		const placeholders = columns.map(() => "?").join(", ");
		for (const row of rows) {
			const record = mapLegacyRow(row);
			await pool.execute(
				`INSERT IGNORE INTO ${quoteIdentifier(collection)} (${columns.map(quoteIdentifier).join(", ")})
				 VALUES (${placeholders})`,
				[
					row.id,
					...collectionValues(collection, record),
					row.owner_admin_email,
					payloadForStorage(record),
					row.created_at,
					row.updated_at,
				],
			);
		}
	}
}

async function ensureDataOwnershipColumns(): Promise<void> {
	const tables = ["admin_records", ...Object.keys(collectionSchemas)];
	for (const table of tables) {
		const [columns] = await pool.query<RowDataPacket[]>(`SHOW COLUMNS FROM ${quoteIdentifier(table)}`);
		if (columns.some((column) => column.Field === "owner_admin_email")) continue;
		await pool.query(`ALTER TABLE ${quoteIdentifier(table)} ADD COLUMN owner_admin_email VARCHAR(254) NULL`);
	}
}

async function assignExistingAdminProfiles(): Promise<void> {
	await pool.query(
		`UPDATE \`admin_profiles\` AS profiles
		 JOIN \`admin_users\` AS accounts ON accounts.email = profiles.email
		 SET profiles.owner_admin_email = accounts.email
		 WHERE profiles.owner_admin_email IS NULL`,
	);
}

export async function initializeDataStore(): Promise<void> {
	await ensureDatabaseExists();
	await preserveLegacyUsersTable();
	await applySchema();
	await ensureAdminRoleColumn();
	await ensureDataOwnershipColumns();
	await pool.query("SELECT 1");
	await migrateLegacyUsersTable();
	await migrateLegacyCollections();
	await assignExistingAdminProfiles();
}

async function ensureAdminRoleColumn(): Promise<void> {
	const [columns] = await pool.query<RowDataPacket[]>("SHOW COLUMNS FROM `admin_users`");
	if (columns.some((column) => column.Field === "role")) return;
	await pool.query("ALTER TABLE `admin_users` ADD COLUMN `role` VARCHAR(32) NOT NULL DEFAULT 'admin' AFTER `password_hash`");
}

class MysqlDataStore {
	async queueInitialFirebaseSnapshot(): Promise<void> {
		const connection = await pool.getConnection();
		try {
			await connection.beginTransaction();
			const [state] = await connection.execute<ResultSetHeader>(
				"INSERT IGNORE INTO firebase_sync_state (state_key) VALUES (?)",
				["public_catalog_v1"],
			);
			if (state.affectedRows === 0) {
				await connection.commit();
				return;
			}

			for (const collection of firebaseSyncCollections) {
				const rows = collectionSchemas[collection]
					? (await connection.execute<DomainStoredRow[]>(
							`SELECT id, payload, created_at, updated_at FROM ${quoteIdentifier(collection)}`,
						))[0]
					: (await connection.execute<StoredRow[]>(
							"SELECT id, collection_name, owner_admin_email, payload, created_at, updated_at FROM admin_records WHERE collection_name = ?",
							[collection],
						))[0];
				for (const row of rows) {
					const record = mapRecord(row as DomainStoredRow);
					await enqueueFirebaseSyncEvent(connection, collection, record.id, "upsert", record);
				}
			}
			await connection.commit();
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}

	async claimFirebaseSyncBatch(batchSize = 25): Promise<FirebaseSyncEvent[]> {
		const connection = await pool.getConnection();
		try {
			await connection.beginTransaction();
			const [rows] = await connection.execute<RowDataPacket[]>(
				`SELECT id, collection_name, document_id, operation, payload, attempts
				 FROM firebase_sync_outbox
				 WHERE processed_at IS NULL AND next_attempt_at <= UTC_TIMESTAMP(3)
					AND (locked_until IS NULL OR locked_until <= UTC_TIMESTAMP(3))
				 ORDER BY id LIMIT ? FOR UPDATE`,
				[batchSize],
			);
			if (rows.length === 0) {
				await connection.commit();
				return [];
			}

			const ids = rows.map((row) => String(row.id));
			const placeholders = ids.map(() => "?").join(", ");
			await connection.execute(
				`UPDATE firebase_sync_outbox
				 SET locked_until = DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 60 SECOND), attempts = attempts + 1
				 WHERE id IN (${placeholders})`,
				ids,
			);
			await connection.commit();
			return rows.map((row) => {
				const operation = row.operation === "delete" ? "delete" : "upsert";
				return {
					id: String(row.id),
					collectionName: String(row.collection_name),
					documentId: String(row.document_id),
					operation,
					payload: operation === "delete" ? null : {
						...parsePayload(row.payload),
						id: String(row.document_id),
					},
					attempts: Number(row.attempts) + 1,
				};
			});
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}

	async completeFirebaseSyncEvent(id: string): Promise<void> {
		await pool.execute(
			"UPDATE firebase_sync_outbox SET processed_at = UTC_TIMESTAMP(3), locked_until = NULL, last_error = NULL WHERE id = ?",
			[id],
		);
	}

	async retryFirebaseSyncEvent(id: string, attempts: number, error: string): Promise<void> {
		const backoffSeconds = Math.min(60 * 2 ** Math.max(0, attempts - 1), 3600);
		const nextAttempt = new Date(Date.now() + backoffSeconds * 1000);
		await pool.execute(
			"UPDATE firebase_sync_outbox SET locked_until = NULL, next_attempt_at = ?, last_error = ? WHERE id = ?",
			[nextAttempt, error.slice(0, 4000), id],
		);
	}

	async findAdminByEmail(email: string): Promise<AdminAccount | null> {
		const [rows] = await pool.execute<RowDataPacket[]>(
			`SELECT id, name, email, password_hash, role
			 FROM \`admin_users\` WHERE email = ? LIMIT 1`,
			[email],
		);
		const row = rows[0] as (RowDataPacket & { id: string; name: string; email: string; password_hash: string; role: string }) | undefined;
		if (!row) return null;
		return { id: row.id, name: row.name, email: row.email, passwordHash: row.password_hash, role: row.role === "super_admin" ? "super_admin" : "admin" };
	}

	async getAdminSessionIdentity(email: string): Promise<{ id: string; role: AdminRole } | null> {
		const [rows] = await pool.execute<RowDataPacket[]>(
			`SELECT id, role FROM \`admin_users\` WHERE email = ? LIMIT 1`,
			[email],
		);
		const row = rows[0];
		const role = row?.role;
		if (!row || typeof role !== "string") return null;
		return { id: String(row.id), role: role === "super_admin" ? "super_admin" : "admin" };
	}

	async listAdminAccounts(): Promise<PublicAdminAccount[]> {
		const [rows] = await pool.execute<RowDataPacket[]>(
			`SELECT id, name, email, role FROM \`admin_users\` ORDER BY created_at ASC, email ASC`,
		);
		return rows.map((row) => ({
			id: String(row.id),
			name: String(row.name),
			email: String(row.email),
			role: row.role === "super_admin" ? "super_admin" : "admin",
		}));
	}

	async findAdminById(id: string): Promise<PublicAdminAccount | null> {
		const [rows] = await pool.execute<RowDataPacket[]>(
			`SELECT id, name, email, role FROM \`admin_users\` WHERE id = ? LIMIT 1`,
			[id],
		);
		const row = rows[0];
		if (!row) return null;
		return {
			id: String(row.id),
			name: String(row.name),
			email: String(row.email),
			role: row.role === "super_admin" ? "super_admin" : "admin",
		};
	}

	async deleteAdminById(id: string): Promise<boolean> {
		const [result] = await pool.execute<ResultSetHeader>(
			`DELETE FROM \`admin_users\` WHERE id = ? AND role = 'admin'`,
			[id],
		);
		return result.affectedRows === 1;
	}

	async createAdminAccount(
		name: string,
		email: string,
		passwordHash: string,
	): Promise<PublicAdminAccount | null> {
		if (email === config.adminEmail) return null;
		const id = randomUUID();
		const now = new Date();
		try {
			await pool.execute(
				`INSERT INTO \`admin_users\` (id, name, email, password_hash, role, created_at, updated_at)
				 VALUES (?, ?, ?, ?, 'admin', ?, ?)`,
				[id, name, email, passwordHash, now, now],
			);
		} catch (error) {
			if ((error as { code?: string }).code === "ER_DUP_ENTRY") return null;
			throw error;
		}
		return { id, name, email, role: "admin" };
	}

	async ensureBootstrapAdmin(name: string, email: string, passwordHash: string): Promise<void> {
		const id = randomUUID();
		const now = new Date();
		await pool.execute(
			`INSERT INTO \`admin_users\` (id, name, email, password_hash, role, created_at, updated_at)
			 VALUES (?, ?, ?, ?, 'super_admin', ?, ?)
			 ON DUPLICATE KEY UPDATE role = 'super_admin', updated_at = VALUES(updated_at)`,
			[id, name, email, passwordHash, now, now],
		);
	}

	async setAdminPassword(email: string, passwordHash: string): Promise<void> {
		const now = new Date();
		const id = randomUUID();
		const name = email.split("@")[0]?.slice(0, 120) || "Admin";
		await pool.execute<ResultSetHeader>(
			`INSERT INTO \`admin_users\` (id, name, email, password_hash, role, created_at, updated_at)
			 VALUES (?, ?, ?, ?, 'admin', ?, ?)
			 ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), updated_at = VALUES(updated_at)`,
			[id, name, email, passwordHash, now, now],
		);
	}

	async listTodos(userId: string): Promise<TodoRecord[]> {
		const [rows] = await pool.execute<TodoStoredRow[]>(
			"SELECT id, user_id, task, is_completed, created_at, updated_at FROM `todos` WHERE user_id = ? ORDER BY id ASC",
			[userId],
		);
		return rows.map(mapTodoRow);
	}

	async getTodoById(id: number, userId: string): Promise<TodoRecord | null> {
		const [rows] = await pool.execute<TodoStoredRow[]>(
			"SELECT id, user_id, task, is_completed, created_at, updated_at FROM `todos` WHERE id = ? AND user_id = ? LIMIT 1",
			[id, userId],
		);
		return rows[0] ? mapTodoRow(rows[0]) : null;
	}

	async createTodo(task: string, userId: string): Promise<TodoRecord> {
		const [result] = await pool.execute<ResultSetHeader>(
			"INSERT INTO `todos` (user_id, task, is_completed) VALUES (?, ?, 0)",
			[userId, task],
		);
		const todo = await this.getTodoById(Number(result.insertId), userId);
		if (!todo) throw new Error("Tugas yang baru dibuat tidak dapat dibaca.");
		return todo;
	}

	async updateTodo(
		id: number,
		userId: string,
		changes: { task?: string; is_completed?: boolean },
	): Promise<number> {
		const assignments: string[] = [];
		const values: Array<string | number> = [];
		if (changes.task !== undefined) {
			assignments.push("task = ?");
			values.push(changes.task);
		}
		if (changes.is_completed !== undefined) {
			assignments.push("is_completed = ?");
			values.push(changes.is_completed ? 1 : 0);
		}
		if (assignments.length === 0) return 0;
		assignments.push("updated_at = UTC_TIMESTAMP(3)");
		const [result] = await pool.execute<ResultSetHeader>(
			`UPDATE \`todos\` SET ${assignments.join(", ")} WHERE id = ? AND user_id = ?`,
			[...values, id, userId],
		);
		return result.affectedRows;
	}

	async deleteTodo(id: number, userId: string): Promise<number> {
		const [result] = await pool.execute<ResultSetHeader>(
			"DELETE FROM `todos` WHERE id = ? AND user_id = ?",
			[id, userId],
		);
		return result.affectedRows;
	}

	async list(collection: string, actor: AdminDataAccess): Promise<DataRecord[]> {
		validateCollectionName(collection);
		const scope = ownerFilter(actor);
		if (collectionSchemas[collection]) {
			const [rows] = await pool.execute<DomainStoredRow[]>(
				`SELECT id, payload, created_at, updated_at
				 FROM ${quoteIdentifier(collection)} WHERE 1 = 1${scope.sql} ORDER BY created_at ASC, id ASC`,
				scope.values,
			);
			return rows.map(mapRecord);
		}
		const [rows] = await pool.execute<StoredRow[]>(
			`SELECT id, collection_name, payload, created_at, updated_at
				 FROM \`admin_records\` WHERE collection_name = ?${scope.sql} ORDER BY created_at ASC, id ASC`,
			[collection, ...scope.values],
		);
		return rows.map(mapLegacyRow);
	}

	async listPage(
		collection: string,
		actor: AdminDataAccess,
		options: ListOptions,
	): Promise<ListPage<DataRecord>> {
		return this.queryPage(collection, actor, options, false);
	}

	async listPublic(collection: string): Promise<DataRecord[]> {
		if (!isPublicAppCollection(collection)) {
			throw new Error("Koleksi tidak tersedia untuk aplikasi publik.");
		}
		const allRecords = await this.list(collection, { email: "", role: "super_admin" });
		return allRecords
			.filter(isPublicAppRecord)
			.map((record) => toPublicAppRecord(collection, record));
	}

	async listPublicPage(collection: string, options: ListOptions): Promise<ListPage<DataRecord>> {
		if (!isPublicAppCollection(collection)) {
			throw new Error("Koleksi tidak tersedia untuk aplikasi publik.");
		}
		const page = await this.queryPage(collection, { email: "", role: "super_admin" }, options, true);
		return {
			...page,
			data: page.data
				.filter(isPublicAppRecord)
				.map((record) => toPublicAppRecord(collection, record)),
		};
	}

	private async queryPage(
		collection: string,
		actor: AdminDataAccess,
		options: ListOptions,
		publicOnly: boolean,
	): Promise<ListPage<DataRecord>> {
		validateCollectionName(collection);
		const domain = Boolean(collectionSchemas[collection]);
		const table = domain ? quoteIdentifier(collection) : "`admin_records`";
		const where = listWhere(collection, actor, options, publicOnly);
		const [countRows] = await pool.execute<RowDataPacket[]>(
			`SELECT COUNT(*) AS total FROM ${table} WHERE ${where.sql}`,
			where.values,
		);
		const total = Number(countRows[0]?.total ?? 0);
		const offset = (options.page - 1) * options.limit;
		const sort = listSortExpression(collection, options.sort);
		const [rows] = domain
			? await pool.execute<DomainStoredRow[]>(
					`SELECT id, payload, created_at, updated_at FROM ${table}
					 WHERE ${where.sql} ORDER BY ${sort} ${options.order}, id ASC LIMIT ? OFFSET ?`,
					[...where.values, options.limit, offset],
				)
			: await pool.execute<StoredRow[]>(
					`SELECT id, collection_name, owner_admin_email, payload, created_at, updated_at FROM ${table}
					 WHERE ${where.sql} ORDER BY ${sort} ${options.order}, id ASC LIMIT ? OFFSET ?`,
					[...where.values, options.limit, offset],
				);
		return {
			data: rows.map((row) => mapRecord(row as DomainStoredRow)),
			pagination: {
				page: options.page,
				limit: options.limit,
				total,
				totalPages: Math.ceil(total / options.limit),
			},
		};
	}

	async get(collection: string, id: string, actor: AdminDataAccess): Promise<DataRecord | null> {
		validateCollectionName(collection);
		const scope = ownerFilter(actor);
		if (collectionSchemas[collection]) {
			const [rows] = await pool.execute<DomainStoredRow[]>(
				`SELECT id, payload, created_at, updated_at
				 FROM ${quoteIdentifier(collection)} WHERE id = ?${scope.sql} LIMIT 1`,
				[id, ...scope.values],
			);
			return rows[0] ? mapRecord(rows[0]) : null;
		}
		const [rows] = await pool.execute<StoredRow[]>(
			`SELECT id, collection_name, payload, created_at, updated_at
				 FROM \`admin_records\` WHERE collection_name = ? AND id = ?${scope.sql} LIMIT 1`,
			[collection, id, ...scope.values],
		);
		return rows[0] ? mapLegacyRow(rows[0]) : null;
	}

	async create(collection: string, input: Record<string, unknown>, actor: AdminDataAccess): Promise<DataRecord> {
		validateCollectionName(collection);
		const id = randomUUID();
		const now = new Date();
		const record: DataRecord = {
			...input,
			id,
			createdAt: now.toISOString(),
			updatedAt: now.toISOString(),
		};
		const connection = await pool.getConnection();
		try {
			await connection.beginTransaction();
			if (collectionSchemas[collection]) {
				const fields = collectionFields(collection);
				const columns = ["id", ...fields, "owner_admin_email", "payload", "created_at", "updated_at"];
				await connection.execute(
					`INSERT INTO ${quoteIdentifier(collection)} (${columns.map(quoteIdentifier).join(", ")})
					 VALUES (${columns.map(() => "?").join(", ")})`,
					[id, ...collectionValues(collection, record), actor.email, payloadForStorage(record), now, now],
				);
			} else {
				await connection.execute(
					`INSERT INTO \`admin_records\` (id, collection_name, owner_admin_email, payload, created_at, updated_at)
					 VALUES (?, ?, ?, ?, ?, ?)`,
					[id, collection, actor.email, payloadForStorage(record), now, now],
				);
			}
			await enqueueFirebaseSyncEvent(connection, collection, id, "upsert", record);
			await connection.commit();
			return record;
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}

	async update(
		collection: string,
		id: string,
		input: Record<string, unknown>,
		actor: AdminDataAccess,
		replace = false,
	): Promise<DataRecord | null> {
		validateCollectionName(collection);
		const connection = await pool.getConnection();
		try {
			await connection.beginTransaction();
			const domain = Boolean(collectionSchemas[collection]);
			const scope = ownerFilter(actor);
			const [rows] = domain
				? await connection.execute<DomainStoredRow[]>(
						`SELECT id, payload, created_at, updated_at
						 FROM ${quoteIdentifier(collection)} WHERE id = ?${scope.sql} LIMIT 1 FOR UPDATE`,
						[id, ...scope.values],
					)
				: await connection.execute<StoredRow[]>(
						`SELECT id, collection_name, payload, created_at, updated_at
						 FROM \`admin_records\` WHERE collection_name = ? AND id = ?${scope.sql} LIMIT 1 FOR UPDATE`,
						[collection, id, ...scope.values],
					);
			const previousRow = rows[0] as DomainStoredRow | undefined;
			if (!previousRow) {
				await connection.rollback();
				return null;
			}

			const previous = mapRecord(previousRow);
			const userFields = { ...input };
			delete userFields.id;
			delete userFields.createdAt;
			delete userFields.updatedAt;
			const now = new Date();
			const updated: DataRecord = {
				...(replace ? {} : previous),
				...userFields,
				id: previous.id,
				createdAt: previous.createdAt,
				updatedAt: now.toISOString(),
			};

			if (domain) {
				const fields = collectionFields(collection);
				const assignments = fields.map((field) => `${quoteIdentifier(field)} = ?`);
				await connection.execute(
					`UPDATE ${quoteIdentifier(collection)} SET ${[...assignments, "payload = ?", "updated_at = ?"].join(", ")}
					 WHERE id = ?`,
					[...collectionValues(collection, updated), payloadForStorage(updated), now, id],
				);
			} else {
				await connection.execute(
					`UPDATE \`admin_records\` SET payload = ?, updated_at = ?
					 WHERE collection_name = ? AND id = ?`,
					[payloadForStorage(updated), now, collection, id],
				);
			}
			await enqueueFirebaseSyncEvent(connection, collection, id, "upsert", updated);
			await connection.commit();
			return updated;
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}

	async remove(collection: string, id: string, actor: AdminDataAccess): Promise<DataRecord | null> {
		validateCollectionName(collection);
		const connection = await pool.getConnection();
		try {
			await connection.beginTransaction();
			const domain = Boolean(collectionSchemas[collection]);
			const scope = ownerFilter(actor);
			const [rows] = domain
				? await connection.execute<DomainStoredRow[]>(
						`SELECT id, payload, created_at, updated_at
						 FROM ${quoteIdentifier(collection)} WHERE id = ?${scope.sql} LIMIT 1 FOR UPDATE`,
						[id, ...scope.values],
					)
				: await connection.execute<StoredRow[]>(
						`SELECT id, collection_name, payload, created_at, updated_at
						 FROM \`admin_records\` WHERE collection_name = ? AND id = ?${scope.sql} LIMIT 1 FOR UPDATE`,
						[collection, id, ...scope.values],
					);
			const row = rows[0] as DomainStoredRow | undefined;
			const record = row ? mapRecord(row) : null;
			if (!record) {
				await connection.rollback();
				return null;
			}

			if (domain) {
				await connection.execute(`DELETE FROM ${quoteIdentifier(collection)} WHERE id = ?`, [id]);
			} else {
				await connection.execute(
					`DELETE FROM \`admin_records\` WHERE collection_name = ? AND id = ?`,
					[collection, id],
				);
			}
			await enqueueFirebaseSyncEvent(connection, collection, id, "delete", null);
			await connection.commit();
			return record;
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}
}

export const dataStore = new MysqlDataStore();

export function parseRecordInput(value: unknown): Record<string, unknown> | null {
	return isPlainObject(value) ? value : null;
}

const requiredRecordFields: Record<string, string[]> = {
	flowers: ["name"], birds: ["name"], fish: ["name"], pets: ["name"],
	supplies: ["name"], inventory: ["name"], users: ["name"],
	community_posts: ["title", "content"], market_locations: ["name"],
};
const imageSourceFields = new Set(["imageUrl", "image_url", "image", "photoUrl", "photo_url", "photo", "gambar", "foto"]);

export function validateRecordInput(collection: string, input: Record<string, unknown>, partial = false): string | null {
	const schema = collectionSchemas[collection];
	if (!schema) return null;
	for (const field of requiredRecordFields[collection] ?? []) {
		if ((!partial && !(field in input)) || (field in input && (typeof input[field] !== "string" || !(input[field] as string).trim()))) {
			return `${field} wajib diisi.`;
		}
	}
	for (const [field, value] of Object.entries(input)) {
		if (imageSourceFields.has(field) && value !== null && value !== undefined && value !== "") {
			if (typeof value !== "string" || value.length > 7_100_000) return "Sumber gambar tidak valid.";
			const isStoredMediaUrl = /^\/api\/media\/[0-9a-f-]{36}\.(png|jpg|webp|gif|avif|bmp)$/i.test(value);
			const isSafeDataUrl = /^data:image\/(png|jpeg|jpg|webp|gif|avif|bmp);base64,[A-Za-z0-9+/]+=*$/i.test(value);
			const isWebUrl = /^https?:\/\/\S+$/i.test(value) && value.length <= 2048;
			const isLocalPath = value.length <= 2048 && value.startsWith("/") && !value.startsWith("//") && !(value.split(/[?#]/, 1)[0] ?? "").split("/").includes("..");
			if (!isStoredMediaUrl && !isSafeDataUrl && !isWebUrl && !isLocalPath) return "Sumber gambar tidak valid.";
		}
		const columnType = schema.columns[field];
		if (!columnType || value === null || value === undefined || value === "") continue;
		if (typeof value === "string" && !value.trim()) {
			if ((requiredRecordFields[collection] ?? []).includes(field)) return `${field} wajib diisi.`;
			continue;
		}
		if (/^(DECIMAL|INT|BIGINT|FLOAT|DOUBLE)/i.test(columnType)) {
			const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
			if (!Number.isFinite(number) || number < 0) return `${field} harus berupa angka nol atau lebih.`;
			if (field === "stock" && (!Number.isInteger(number) || number > 10000)) {
				return "Jumlah harus berupa bilangan bulat antara 0 dan 10.000.";
			}
		}
		if (collection === "users" && field === "email" && (typeof value !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
			return "Format email tidak valid.";
		}
	}
	return null;
}

export async function closeDataStore(): Promise<void> {
	await pool.end();
}
