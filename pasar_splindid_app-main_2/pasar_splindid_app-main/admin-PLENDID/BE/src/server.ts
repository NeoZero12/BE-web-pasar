import cors from "cors";
import express from "express";
import { resolve } from "node:path";
import { config } from "./config";
import { hashPassword } from "./auth";
import { closeDataStore, dataStore, initializeDataStore } from "./data-store";
import { startFirebaseSyncWorker } from "./firebase-sync";
import { errorHandler } from "./middleware/error.middleware";
import { requestLogger } from "./middleware/request-logger.middleware";
import { securityHeaders } from "./middleware/security-headers.middleware";
import { apiRouter } from "./routes/index";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", config.trustProxyHops);

app.use(securityHeaders);
app.use(requestLogger);
app.use(cors({
	origin(origin, callback) {
		if (!origin || config.corsOrigins.includes(origin)) {
			callback(null, true);
			return;
		}
		callback(null, false);
	},
	methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
	allowedHeaders: ["Content-Type", "Authorization"],
	credentials: true,
}));
app.use(express.json({ limit: "8mb" }));
app.use("/api/media", (_request, response, next) => {
	response.setHeader("Access-Control-Allow-Origin", "*");
	next();
});
for (const directory of ["uploads", "src/uploads", "dist/uploads"]) {
	app.use("/api/media", express.static(resolve(__dirname, "..", directory), { fallthrough: true, immutable: true, maxAge: "1y" }));
}
app.use("/api", apiRouter);

app.get("/", (_request, response) => {
	response.json({ success: true, message: "Splendid Admin API aktif." });
});

app.use((_request, response) => {
	response.status(404).json({ success: false, message: "Endpoint tidak ditemukan.", error: "Endpoint tidak ditemukan." });
});

app.use(errorHandler);

async function startServer(): Promise<void> {
	await initializeDataStore();
	if (config.firebaseSyncEnabled) await dataStore.queueInitialFirebaseSnapshot();
	if (!(await dataStore.findAdminByEmail(config.adminEmail))) {
		const name = config.adminEmail.split("@")[0]?.slice(0, 120) || "Admin";
		await dataStore.ensureBootstrapAdmin(name, config.adminEmail, await hashPassword(config.adminPassword));
	}
	const stopFirebaseSync = startFirebaseSyncWorker();
	const server = app.listen(config.port, () => {
		console.log(`Splendid Admin API berjalan di http://localhost:${config.port}/api`);
		console.log(`Database aktif: ${config.database.name}`);
	});

	const shutdown = () => {
		stopFirebaseSync();
		server.close(() => {
			void closeDataStore();
		});
	};
	process.once("SIGINT", shutdown);
	process.once("SIGTERM", shutdown);
}

void startServer().catch((error: unknown) => {
	console.error("Gagal menghubungkan backend ke database:", error);
	process.exitCode = 1;
	void closeDataStore();
});
