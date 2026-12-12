import type { RequestHandler } from "express";

export const requestLogger: RequestHandler = (request, response, next) => {
	const startedAt = process.hrtime.bigint();
	const path = request.originalUrl.split("?", 1)[0] || request.path;
	response.once("finish", () => {
		const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
		console.info(JSON.stringify({
			level: response.statusCode >= 500 ? "error" : "info",
			method: request.method,
			path,
			status: response.statusCode,
			durationMs: Math.round(durationMs * 100) / 100,
		}));
	});
	next();
};
