import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, _next) => {
	const bodyError = (
		typeof error === "object" && error !== null
			? error
			: {}
	) as { type?: string; message?: string };
	if (bodyError.type === "entity.parse.failed") {
		response.status(400).json({ success: false, message: "Body JSON tidak valid.", error: "Body JSON tidak valid." });
		return;
	}
	if (bodyError.type === "entity.too.large") {
		response.status(413).json({ success: false, message: "Ukuran body melebihi batas 8 MB.", error: "Ukuran body melebihi batas 8 MB." });
		return;
	}
	if (
		bodyError.message === "Nama koleksi tidak valid." ||
		bodyError.message === "Nama tabel atau kolom tidak valid." ||
		bodyError.message === "Kolom pencarian tidak valid."
	) {
		response.status(400).json({ success: false, message: bodyError.message, error: bodyError.message });
		return;
	}
	const errorName = error instanceof Error ? error.name : "UnknownError";
	console.error(JSON.stringify({
		level: "error",
		method: request.method,
		path: request.path,
		status: 500,
		error: errorName,
	}));
	response.status(500).json({ success: false, message: "Terjadi kesalahan pada server.", error: "Terjadi kesalahan pada server." });
};
