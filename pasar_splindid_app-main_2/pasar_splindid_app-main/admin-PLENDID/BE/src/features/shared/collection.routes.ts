import { Router, type RequestHandler } from "express";
import { requireAdmin } from "../../middleware/auth.middleware";
import type { CollectionModel } from "../../models/collection.model";
import {
	createCollectionController,
	type CollectionController,
} from "./collection.controller";

export function createCollectionRouter(
	model: CollectionModel,
	controller: CollectionController = createCollectionController(model),
	options: { deleteMiddleware?: RequestHandler } = {},
) {
	const router = Router();
	router.use(requireAdmin);
	router.get("/", controller.list);
	router.post("/", controller.create);
	router.get("/:id", controller.get);
	router.patch("/:id", controller.patch);
	router.put("/:id", controller.replace);
	if (options.deleteMiddleware) {
		router.delete("/:id", options.deleteMiddleware, controller.remove);
	} else {
		router.delete("/:id", controller.remove);
	}
	return router;
}
