import type { RequestHandler, Response } from "express";
import type { AdminIdentity } from "../../auth";
import { parseRecordInput, type DataRecord } from "../../data-store";
import type { CollectionModel } from "../../models/collection.model";
import { parseListOptions } from "../../validation/list-query";

function pathParameter(value: string | string[] | undefined): string {
	return typeof value === "string" ? value : "";
}

function actorFor(response: Response): AdminIdentity {
	return response.locals.admin as AdminIdentity;
}

export function createCollectionController(model: CollectionModel) {
	const list: RequestHandler = async (request, response) => {
		const parsed = parseListOptions(request.query);
		if (parsed.error) {
			response.status(400).json({ error: parsed.error });
			return;
		}
		if (parsed.options) {
			const page = await model.listPage(actorFor(response), parsed.options);
			response.json({ data: page.data, pagination: page.pagination });
			return;
		}
		response.json({ data: await model.list(actorFor(response)) });
	};

	const get: RequestHandler = async (request, response) => {
		const record = await model.get(pathParameter(request.params.id), actorFor(response));
		if (!record) {
			response.status(404).json({ error: "Data tidak ditemukan." });
			return;
		}
		response.json({ data: record });
	};

	const create: RequestHandler = async (request, response) => {
		const input = parseRecordInput(request.body);
		if (!input) {
			response.status(400).json({ error: "Body harus berupa objek JSON." });
			return;
		}
		const validationError = model.validate(input);
		if (validationError) {
			response.status(400).json({ error: validationError });
			return;
		}
		const record = await model.create(input, actorFor(response));
		response.status(201).json({ data: record });
	};

	const update = (replace: boolean): RequestHandler => async (request, response) => {
		const input = parseRecordInput(request.body);
		if (!input) {
			response.status(400).json({ error: "Body harus berupa objek JSON." });
			return;
		}
		const validationError = model.validate(input, !replace);
		if (validationError) {
			response.status(400).json({ error: validationError });
			return;
		}
		const record = await model.update(
			pathParameter(request.params.id),
			input,
			actorFor(response),
			replace,
		);
		if (!record) {
			response.status(404).json({ error: "Data tidak ditemukan." });
			return;
		}
		response.json({ data: record });
	};

	const remove: RequestHandler = async (request, response) => {
		const record = await model.remove(pathParameter(request.params.id), actorFor(response));
		if (!record) {
			response.status(404).json({ error: "Data tidak ditemukan." });
			return;
		}
		response.json({ data: record });
	};

	return { list, get, create, patch: update(false), replace: update(true), remove };
}

export type CollectionController = ReturnType<typeof createCollectionController>;
export type CollectionRecord = DataRecord;
