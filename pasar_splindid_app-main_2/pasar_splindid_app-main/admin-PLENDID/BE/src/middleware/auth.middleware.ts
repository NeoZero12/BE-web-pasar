import type { NextFunction, Request, Response } from "express";
import { verifyAdminToken, type AdminIdentity } from "../auth";
import { dataStore } from "../data-store";

export async function requireAdmin(
	request: Request,
	response: Response,
	next: NextFunction,
): Promise<void> {
	const authorization = request.get("authorization");
	const match = authorization?.match(/^Bearer\s+(.+)$/i);
	const payload = match ? verifyAdminToken(match[1] ?? "") : null;
	if (!payload) {
		response.status(401).json({ error: "Sesi admin tidak valid atau sudah berakhir." });
		return;
	}

	const role = await dataStore.getAdminRole(payload.email);
	if (!role) {
		response.status(401).json({ error: "Akun admin tidak ditemukan atau sudah dihapus." });
		return;
	}

	response.locals.admin = { email: payload.email, role } satisfies AdminIdentity;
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
		response.status(403).json({ error: "Hanya super admin yang dapat mengelola akun admin." });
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
		response.status(403).json({ error: "Hanya super admin yang dapat menghapus profil pengguna." });
		return;
	}
	next();
}
