import type { RequestHandler } from "express";
import { parseRecordInput } from "../../data-store";

function respondInvalid(response: Parameters<RequestHandler>[1], message: string): void {
	response.status(400).json({ success: false, message, error: message });
}

export const validateCreateTodo: RequestHandler = (request, response, next) => {
	const body = parseRecordInput(request.body);
	if (!body || typeof body.task !== "string" || !body.task.trim()) {
		respondInvalid(response, "Task wajib berupa teks dan tidak boleh kosong.");
		return;
	}
	if (body.task.length > 500) {
		respondInvalid(response, "Task maksimal 500 karakter.");
		return;
	}
	if (body.is_completed !== undefined && typeof body.is_completed !== "boolean") {
		respondInvalid(response, "is_completed harus berupa true atau false.");
		return;
	}
	next();
};

export const validateUpdateTodo: RequestHandler = (request, response, next) => {
	const body = parseRecordInput(request.body);
	if (!body) {
		respondInvalid(response, "Body harus berupa objek JSON.");
		return;
	}
	const { task, is_completed: isCompleted } = body;
	if (task === undefined && isCompleted === undefined) {
		respondInvalid(response, "Isi minimal task atau is_completed.");
		return;
	}
	if (task !== undefined && (typeof task !== "string" || !task.trim())) {
		respondInvalid(response, "Task harus berupa teks dan tidak boleh kosong.");
		return;
	}
	if (typeof task === "string" && task.length > 500) {
		respondInvalid(response, "Task maksimal 500 karakter.");
		return;
	}
	if (isCompleted !== undefined && typeof isCompleted !== "boolean") {
		respondInvalid(response, "is_completed harus berupa true atau false.");
		return;
	}
	next();
};
