import type { RequestHandler, Response } from "express";
import type { AdminIdentity } from "../../auth";
import { parseRecordInput } from "../../data-store";
import { todosModel } from "./todos.model";

function adminId(response: Response): string {
	return String(response.locals.userId ?? (response.locals.admin as AdminIdentity).email);
}

function todoId(value: string | string[] | undefined): number | null {
	if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
	const parsed = Number(value);
	return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function invalidId(response: Response): void {
	response.status(400).json({ success: false, message: "ID tugas harus berupa bilangan bulat positif." });
}

function notFound(response: Response): void {
	response.status(404).json({ success: false, message: "Tugas tidak ditemukan!" });
}

export const todosController = {
	getTodos: (async (_request, response) => {
		const data = await todosModel.getByUserId(adminId(response));
		response.json({ success: true, data });
	}) satisfies RequestHandler,

	getTodoById: (async (request, response) => {
		const id = todoId(request.params.id);
		if (id === null) {
			invalidId(response);
			return;
		}
		const data = await todosModel.getById(id, adminId(response));
		if (!data) {
			notFound(response);
			return;
		}
		response.json({ success: true, data });
	}) satisfies RequestHandler,

	createTodo: (async (request, response) => {
		const body = parseRecordInput(request.body);
		if (!body || typeof body.task !== "string") {
			response.status(400).json({ success: false, message: "Task wajib diisi." });
			return;
		}
		const data = await todosModel.create(body.task.trim(), adminId(response));
		response.status(201).json({ success: true, message: "Tugas berhasil ditambahkan!", data });
	}) satisfies RequestHandler,

	updateTodo: (async (request, response) => {
		const id = todoId(request.params.id);
		if (id === null) {
			invalidId(response);
			return;
		}
		const body = parseRecordInput(request.body);
		if (!body) {
			response.status(400).json({ success: false, message: "Body harus berupa objek JSON." });
			return;
		}
		const changes: { task?: string; is_completed?: boolean } = {};
		if (typeof body.task === "string") changes.task = body.task.trim();
		if (typeof body.is_completed === "boolean") changes.is_completed = body.is_completed;
		const userId = adminId(response);
		await todosModel.update(id, userId, changes);
		const updated = await todosModel.getById(id, userId);
		if (!updated) {
			notFound(response);
			return;
		}
		response.json({ success: true, message: "Tugas berhasil diperbarui!", data: updated });
	}) satisfies RequestHandler,

	deleteTodo: (async (request, response) => {
		const id = todoId(request.params.id);
		if (id === null) {
			invalidId(response);
			return;
		}
		const removedRows = await todosModel.delete(id, adminId(response));
		if (removedRows === 0) {
			notFound(response);
			return;
		}
		response.json({ success: true, message: "Tugas berhasil dihapus!" });
	}) satisfies RequestHandler,
};
