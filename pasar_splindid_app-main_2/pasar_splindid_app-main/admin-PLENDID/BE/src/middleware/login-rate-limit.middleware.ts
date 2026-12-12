import type { RequestHandler } from "express";

const windowMs = 15 * 60 * 1000;
const maximumRequests = 10;
const buckets = new Map<string, { count: number; resetAt: number }>();
let requestsSinceCleanup = 0;

export const loginRateLimit: RequestHandler = (request, response, next) => {
	const now = Date.now();
	const client = request.ip || request.socket.remoteAddress || "unknown";
	const bucket = buckets.get(client);
	const current = !bucket || bucket.resetAt <= now
		? { count: 0, resetAt: now + windowMs }
		: bucket;

	if (current.count >= maximumRequests) {
		const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
		response.setHeader("Retry-After", String(retryAfterSeconds));
		response.setHeader("RateLimit-Limit", String(maximumRequests));
		response.setHeader("RateLimit-Remaining", "0");
		response.setHeader("RateLimit-Reset", String(Math.ceil(current.resetAt / 1000)));
		response.status(429).json({ error: "Terlalu banyak percobaan login. Coba lagi beberapa menit." });
		return;
	}

	current.count += 1;
	buckets.set(client, current);
	response.setHeader("RateLimit-Limit", String(maximumRequests));
	response.setHeader("RateLimit-Remaining", String(maximumRequests - current.count));
	response.setHeader("RateLimit-Reset", String(Math.ceil(current.resetAt / 1000)));

	requestsSinceCleanup += 1;
	if (requestsSinceCleanup >= 256 || buckets.size > 10_000) {
		requestsSinceCleanup = 0;
		for (const [key, value] of buckets) {
			if (value.resetAt <= now) buckets.delete(key);
		}
	}

	next();
};
