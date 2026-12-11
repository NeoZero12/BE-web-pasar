import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
	const bodyError = (
		typeof error === "object" && error !== null
			? error
			: {}
	) as { type?: string; status?: number; message?: string };
	if (bodyError.type === "entity.parse.failed") {
		response.status(400).json({ error: "Body JSON tidak valid." });
		return;
	}
	if (bodyError.type === "entity.too.large") {
		response.status(413).json({ error: "Ukuran body melebihi batas 8 MB." });
		return;
	}
	if (
		bodyError.message === "Nama koleksi tidak valid." ||
		bodyError.message === "Nama tabel atau kolom tidak valid."
	) {
		response.status(400).json({ error: bodyError.message });
		return;
	}
	console.error(error);
	response.status(500).json({ error: "Terjadi kesalahan pada server." });
};
