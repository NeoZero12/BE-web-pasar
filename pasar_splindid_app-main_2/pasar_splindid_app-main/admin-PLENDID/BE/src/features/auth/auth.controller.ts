import type { RequestHandler } from "express";
import { ADMIN_SESSION_COOKIE, type AdminIdentity } from "../../auth";
import { config } from "../../config";
import { parseRecordInput } from "../../data-store";
import { authModel } from "./auth.model";

function pathParameter(value: string | string[] | undefined): string {
	return typeof value === "string" ? value : "";
}

export const authController = {
	login: (async (request, response) => {
		const body = parseRecordInput(request.body);
		if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
			response.status(400).json({ error: "Email dan password wajib diisi." });
			return;
		}
		const admin = await authModel.authenticate(body.email, body.password);
		if (!admin) {
			response.status(401).json({ error: "Email atau password salah." });
			return;
		}
		const session = authModel.createToken(admin);
		response.cookie(ADMIN_SESSION_COOKIE, session.token, {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "lax",
			path: "/api",
			...(body.rememberMe === false ? {} : { maxAge: config.authTokenTtlSeconds * 1000 }),
		});
		// Keep the Bearer token for Postman and existing Flutter clients.
		response.json(session);
	}) satisfies RequestHandler,

	listAdmins: (async (_request, response) => {
		response.json({ data: await authModel.listAdminAccounts() });
	}) satisfies RequestHandler,

	register: (async (request, response) => {
		const body = parseRecordInput(request.body);
		if (
			!body ||
			typeof body.name !== "string" ||
			typeof body.email !== "string" ||
			typeof body.password !== "string"
		) {
			response.status(400).json({ error: "Nama, email, dan password wajib diisi." });
			return;
		}

		const name = body.name.trim();
		const email = body.email.trim().toLowerCase();
		const password = body.password;
		if (name.length < 2 || name.length > 120) {
			response.status(400).json({ error: "Nama harus berisi 2 sampai 120 karakter." });
			return;
		}
		if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			response.status(400).json({ error: "Format email tidak valid." });
			return;
		}
		if (password.length < 12 || password.length > 128) {
			response.status(400).json({ error: "Password harus berisi 12 sampai 128 karakter." });
			return;
		}

		const user = await authModel.createAdminAccount(
			name,
			email,
			await authModel.hashPassword(password),
		);
		if (!user) {
			response.status(409).json({ error: "Email sudah terdaftar." });
			return;
		}
		response.status(201).json({ user });
	}) satisfies RequestHandler,

	deleteAdmin: (async (request, response) => {
		const account = await authModel.findAdminById(pathParameter(request.params.id));
		if (!account) {
			response.status(404).json({ error: "Akun admin tidak ditemukan." });
			return;
		}
		const currentAdmin = response.locals.admin as AdminIdentity;
		if (account.role !== "admin" || account.email === currentAdmin.email) {
			response.status(403).json({ error: "Super admin hanya dapat menghapus akun admin biasa lainnya." });
			return;
		}
		if (!(await authModel.deleteAdminById(account.id))) {
			response.status(409).json({ error: "Akun admin tidak dapat dihapus." });
			return;
		}
		authModel.revokeSessionsForEmail(account.email);
		response.status(204).end();
	}) satisfies RequestHandler,

	me: ((_request, response) => {
		response.json({ user: response.locals.admin });
	}) satisfies RequestHandler,

	logout: ((_request, response) => {
		authModel.revokeSession(response.locals.sessionId);
		response.clearCookie(ADMIN_SESSION_COOKIE, {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "lax",
			path: "/api",
		});
		response.status(204).end();
	}) satisfies RequestHandler,

	changePassword: (async (request, response) => {
		const body = parseRecordInput(request.body);
		if (
			!body ||
			typeof body.currentPassword !== "string" ||
			typeof body.newPassword !== "string"
		) {
			response.status(400).json({ error: "Kata sandi saat ini dan kata sandi baru wajib diisi." });
			return;
		}
		if (body.newPassword.length < 12 || body.newPassword.length > 128) {
			response.status(400).json({ error: "Kata sandi baru harus berisi 12 sampai 128 karakter." });
			return;
		}
		if (body.currentPassword === body.newPassword) {
			response.status(400).json({ error: "Kata sandi baru harus berbeda dari kata sandi saat ini." });
			return;
		}

		const email = (response.locals.admin as AdminIdentity).email;
		if (!(await authModel.authenticate(email, body.currentPassword))) {
			response.status(401).json({ error: "Kata sandi saat ini tidak sesuai." });
			return;
		}
		await authModel.setAdminPassword(email, await authModel.hashPassword(body.newPassword));
		response.status(204).end();
	}) satisfies RequestHandler,
};
