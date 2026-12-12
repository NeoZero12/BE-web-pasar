import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Router, type Request, type Response } from "express";
import type { AdminIdentity } from "../auth";
import { dataStore, isPublicAppCollection, parseRecordInput, validateRecordInput } from "../data-store";
import { adminProfilesRoutes } from "../features/admin-profiles/admin-profiles.routes";
import { authRouter } from "../features/auth/auth.routes";
import { birdsRoutes } from "../features/birds/birds.routes";
import { communityPostsRoutes } from "../features/community-posts/community-posts.routes";
import { fishRoutes } from "../features/fish/fish.routes";
import { flowersRoutes } from "../features/flowers/flowers.routes";
import { inventoryRoutes } from "../features/inventory/inventory.routes";
import { marketLocationsRoutes } from "../features/market-locations/market-locations.routes";
import { petsRoutes } from "../features/pets/pets.routes";
import { suppliesRoutes } from "../features/supplies/supplies.routes";
import { todosRoutes } from "../features/todos/todos.routes";
import { usersRoutes } from "../features/users/users.routes";
import { requireAdmin } from "../middleware/auth.middleware";
import { config } from "../config";
import { uploadFirebaseMedia } from "../firebase-sync";
import { parseListOptions } from "../validation/list-query";

export const apiRouter = Router();
const mediaDirectory = resolve(__dirname, "../../uploads");
const imageExtensions: Record<string, string> = { png: "png", jpeg: "jpg", webp: "webp", gif: "gif", avif: "avif", bmp: "bmp" };

function hasValidImageSignature(imageType: string, imageBytes: Buffer): boolean {
	switch (imageType) {
		case "png":
			return imageBytes.length >= 8 && imageBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
		case "jpeg":
			return imageBytes.length >= 3 && imageBytes[0] === 255 && imageBytes[1] === 216 && imageBytes[2] === 255;
		case "webp":
			return imageBytes.length >= 12 && imageBytes.toString("ascii", 0, 4) === "RIFF" && imageBytes.toString("ascii", 8, 12) === "WEBP";
		case "gif":
			return imageBytes.length >= 6 && ["GIF87a", "GIF89a"].includes(imageBytes.toString("ascii", 0, 6));
		case "avif": {
			const majorBrand = imageBytes.toString("ascii", 8, 12);
			return imageBytes.length >= 16 && imageBytes.toString("ascii", 4, 8) === "ftyp" && ["avif", "avis"].includes(majorBrand);
		}
		case "bmp":
			return imageBytes.length >= 2 && imageBytes.toString("ascii", 0, 2) === "BM";
		default:
			return false;
	}
}

function pathParameter(value: string | string[] | undefined): string {
	return typeof value === "string" ? value : "";
}

apiRouter.get("/health", (_request, response) => {
	response.json({ status: "ok", service: "splendid-admin-api" });
});

// Public, read-only app data. Writes remain behind admin authentication below.
apiRouter.get("/public/:collection", async (request: Request, response: Response) => {
	const collection = pathParameter(request.params.collection);
	if (!isPublicAppCollection(collection)) {
		response.status(404).json({ error: "Koleksi publik tidak ditemukan." });
		return;
	}
	const parsed = parseListOptions(request.query);
	if (parsed.error) {
		response.status(400).json({ error: parsed.error });
		return;
	}
	response.setHeader("Access-Control-Allow-Origin", "*");
	response.setHeader("Cache-Control", "no-store");
	if (parsed.options) {
		const page = await dataStore.listPublicPage(collection, parsed.options);
		response.json({ data: page.data, pagination: page.pagination });
		return;
	}
	response.json({ data: await dataStore.listPublic(collection) });
});

apiRouter.use("/auth", authRouter);
apiRouter.use("/todos", todosRoutes);

apiRouter.post("/media", requireAdmin, async (request: Request, response: Response) => {
	const dataUrl = request.body?.dataUrl;
	if (typeof dataUrl !== "string") {
		response.status(400).json({ error: "Pilih gambar untuk diunggah." });
		return;
	}
	const match = /^data:image\/(png|jpeg|webp|gif|avif|bmp);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(dataUrl);
	if (!match) {
		response.status(400).json({ error: "Gambar harus berformat PNG, JPG, WebP, atau GIF." });
		return;
	}
	const imageType = match[1]?.toLowerCase() ?? "";
	const encodedImage = match[2] ?? "";
	const extension = imageExtensions[imageType];
	const imageBytes = Buffer.from(encodedImage, "base64");
	if (!extension || imageBytes.length === 0 || imageBytes.length > 5 * 1024 * 1024) {
		response.status(400).json({ error: "Ukuran gambar maksimal 5 MB." });
		return;
	}
	if (!hasValidImageSignature(imageType, imageBytes)) {
		response.status(400).json({ error: "Isi file tidak sesuai dengan format gambar yang dipilih." });
		return;
	}
	const fileName = `${randomUUID()}.${extension}`;
	if (config.firebaseSyncEnabled && config.firebaseStorageBucket) {
		const contentType = `image/${imageType === "jpg" ? "jpeg" : imageType}`;
		const url = await uploadFirebaseMedia(fileName, imageBytes, contentType);
		response.status(201).json({ data: { url } });
		return;
	}
	await mkdir(mediaDirectory, { recursive: true });
	await writeFile(resolve(mediaDirectory, fileName), imageBytes, { flag: "wx" });
	response.status(201).json({ data: { url: `/api/media/${fileName}` } });
});

// Stable feature endpoints consumed by the frontend.
apiRouter.use("/data/flowers", flowersRoutes);
apiRouter.use("/data/birds", birdsRoutes);
apiRouter.use("/data/fish", fishRoutes);
apiRouter.use("/data/pets", petsRoutes);
apiRouter.use("/data/supplies", suppliesRoutes);
apiRouter.use("/data/inventory", inventoryRoutes);
apiRouter.use("/data/users", usersRoutes);
apiRouter.use("/data/community_posts", communityPostsRoutes);
apiRouter.use("/data/market_locations", marketLocationsRoutes);
apiRouter.use("/data/admin_profiles", adminProfilesRoutes);

// Keep support for legacy/custom collections stored in admin_records.
apiRouter.use("/data", requireAdmin);

apiRouter.get("/data/:collection", async (request: Request, response: Response) => {
	const collection = pathParameter(request.params.collection);
	const actor = response.locals.admin as AdminIdentity;
	const parsed = parseListOptions(request.query);
	if (parsed.error) {
		response.status(400).json({ error: parsed.error });
		return;
	}
	if (parsed.options) {
		const page = await dataStore.listPage(collection, actor, parsed.options);
		response.json({ data: page.data, pagination: page.pagination });
		return;
	}
	const records = await dataStore.list(collection, actor);
	response.json({ data: records });
});

apiRouter.post("/data/:collection", async (request: Request, response: Response) => {
	const input = parseRecordInput(request.body);
	if (!input) {
		response.status(400).json({ error: "Body harus berupa objek JSON." });
		return;
	}
	const collection = pathParameter(request.params.collection);
	const validationError = validateRecordInput(collection, input);
	if (validationError) {
		response.status(400).json({ error: validationError });
		return;
	}
	const record = await dataStore.create(collection, input, response.locals.admin as AdminIdentity);
	response.status(201).json({ data: record });
});

apiRouter.get("/data/:collection/:id", async (request: Request, response: Response) => {
	const record = await dataStore.get(
		pathParameter(request.params.collection),
		pathParameter(request.params.id),
		response.locals.admin as AdminIdentity,
	);
	if (!record) {
		response.status(404).json({ error: "Data tidak ditemukan." });
		return;
	}
	response.json({ data: record });
});

apiRouter.patch("/data/:collection/:id", async (request: Request, response: Response) => {
	const input = parseRecordInput(request.body);
	if (!input) {
		response.status(400).json({ error: "Body harus berupa objek JSON." });
		return;
	}
	const collection = pathParameter(request.params.collection);
	const validationError = validateRecordInput(collection, input, true);
	if (validationError) {
		response.status(400).json({ error: validationError });
		return;
	}
	const record = await dataStore.update(
		collection,
		pathParameter(request.params.id),
		input,
		response.locals.admin as AdminIdentity,
	);
	if (!record) {
		response.status(404).json({ error: "Data tidak ditemukan." });
		return;
	}
	response.json({ data: record });
});

apiRouter.put("/data/:collection/:id", async (request: Request, response: Response) => {
	const input = parseRecordInput(request.body);
	if (!input) {
		response.status(400).json({ error: "Body harus berupa objek JSON." });
		return;
	}
	const collection = pathParameter(request.params.collection);
	const validationError = validateRecordInput(collection, input);
	if (validationError) {
		response.status(400).json({ error: validationError });
		return;
	}
	const record = await dataStore.update(
		collection,
		pathParameter(request.params.id),
		input,
		response.locals.admin as AdminIdentity,
		true,
	);
	if (!record) {
		response.status(404).json({ error: "Data tidak ditemukan." });
		return;
	}
	response.json({ data: record });
});

apiRouter.delete("/data/:collection/:id", async (request: Request, response: Response) => {
	const collection = pathParameter(request.params.collection);
	const admin = response.locals.admin as AdminIdentity;
	if (collection === "users" && admin.role !== "super_admin") {
		response.status(403).json({ error: "Hanya super admin yang dapat menghapus profil pengguna." });
		return;
	}
	const record = await dataStore.remove(
		collection,
		pathParameter(request.params.id),
		admin,
	);
	if (!record) {
		response.status(404).json({ error: "Data tidak ditemukan." });
		return;
	}
	response.json({ data: record });
});
