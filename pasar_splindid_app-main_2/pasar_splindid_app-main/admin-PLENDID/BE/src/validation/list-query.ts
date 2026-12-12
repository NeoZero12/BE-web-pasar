export interface ListOptions {
	page: number;
	limit: number;
	search?: string;
	category?: string;
	status?: string;
	sort: string;
	order: "ASC" | "DESC";
}

export interface ParsedListOptions {
	requested: boolean;
	options: ListOptions | null;
	error: string | null;
}

const listKeys = ["page", "limit", "search", "category", "status", "sort", "order"] as const;
const allowedSortFields = new Set([
	"id", "createdAt", "updatedAt", "name", "title", "category", "status",
	"price", "stock", "sku", "number", "sector", "species", "author",
]);

function queryString(value: unknown, field: string): string | null {
	if (value === undefined) return null;
	if (typeof value !== "string") throw new Error(`${field} harus berupa satu nilai teks.`);
	return value.trim();
}

function positiveNumber(value: string | null, fallback: number, maximum: number, field: string): number {
	if (value === null || value === "") return fallback;
	const parsed = Number(value);
	if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
		throw new Error(`${field} harus berupa bilangan bulat 1 sampai ${maximum}.`);
	}
	return parsed;
}

export function parseListOptions(query: Record<string, unknown>): ParsedListOptions {
	const requested = listKeys.some((key) => query[key] !== undefined);
	if (!requested) return { requested: false, options: null, error: null };

	try {
		const pageValue = queryString(query.page, "page");
		const limitValue = queryString(query.limit, "limit");
		const search = queryString(query.search, "search");
		const category = queryString(query.category, "category");
		const status = queryString(query.status, "status");
		const sort = queryString(query.sort, "sort");
		const order = queryString(query.order, "order");
		if (search !== null && search.length > 120) throw new Error("search maksimal 120 karakter.");
		if (category !== null && category.length > 120) throw new Error("category maksimal 120 karakter.");
		if (status !== null && status.length > 32) throw new Error("status maksimal 32 karakter.");
		if (sort !== null && !allowedSortFields.has(sort)) throw new Error("sort tidak didukung.");
		if (order !== null && !["asc", "desc"].includes(order.toLowerCase())) {
			throw new Error("order harus asc atau desc.");
		}

		return {
			requested: true,
			options: {
				page: positiveNumber(pageValue, 1, 1_000_000, "page"),
				limit: positiveNumber(limitValue, 50, 100, "limit"),
				...(search ? { search } : {}),
				...(category ? { category } : {}),
				...(status ? { status } : {}),
				sort: sort || "createdAt",
				order: order?.toLowerCase() === "desc" ? "DESC" : "ASC",
			},
			error: null,
		};
	} catch (error) {
		return {
			requested: true,
			options: null,
			error: error instanceof Error ? error.message : "Parameter daftar tidak valid.",
		};
	}
}
