import type { NextFunction, Request, Response } from "express";
import { ADMIN_SESSION_COOKIE, verifyAdminToken, type AdminIdentity } from "../auth";
import { dataStore } from "../data-store";

export async function requireAdmin(
	request: Request,
	response: Response,
	next: NextFunction,
): Promise<void> {
	const authorization = request.get("authorization");
	const match = authorization?.match(/^Bearer\s+(.+)$/i);
	let cookieToken: string | null = null;
	for (const part of (request.get("cookie") ?? "").split(";")) {
		const separator = part.indexOf("=");
		if (separator < 0 || part.slice(0, separator).trim() !== ADMIN_SESSION_COOKIE) continue;
		try {
			cookieToken = decodeURIComponent(part.slice(separator + 1).trim());
		} catch {
			cookieToken = null;
		}
		break;
	}
	const bearerPayload = match ? verifyAdminToken(match[1] ?? "") : null;
	const payload = bearerPayload ?? verifyAdminToken(cookieToken ?? "");
	if (!payload) {
		response.status(401).json({ success: false, message: "Sesi admin tidak valid atau sudah berakhir.", error: "Sesi admin tidak valid atau sudah berakhir." });
		return;
	}

	const identity = await dataStore.getAdminSessionIdentity(payload.email);
	if (!identity) {
		response.status(401).json({ success: false, message: "Akun admin tidak ditemukan atau sudah dihapus.", error: "Akun admin tidak ditemukan atau sudah dihapus." });
		return;
	}

	response.locals.admin = { email: payload.email, role: identity.role } satisfies AdminIdentity;
	response.locals.userId = identity.id;
	response.locals.sessionId = payload.jti;
	next();
}

export function requireSuperAdmin(
	_request: Request,
	response: Response,
	next: NextFunction,
): void {
	const admin = response.locals.admin as AdminIdentity | undefined;
	if (admin?.role !== "super_admin") {
		response.status(403).json({ success: false, message: "Hanya super admin yang dapat mengelola akun admin.", error: "Hanya super admin yang dapat mengelola akun admin." });
		return;
	}
	next();
}

export function requireSuperAdminForUserProfiles(
	_request: Request,
	response: Response,
	next: NextFunction,
): void {
	const admin = response.locals.admin as AdminIdentity | undefined;
	if (admin?.role !== "super_admin") {
		response.status(403).json({ success: false, message: "Hanya super admin yang dapat menghapus profil pengguna.", error: "Hanya super admin yang dapat menghapus profil pengguna." });
		return;
	}
	next();
}
