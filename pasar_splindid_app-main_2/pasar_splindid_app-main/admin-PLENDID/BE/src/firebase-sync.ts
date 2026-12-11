import { randomUUID } from "node:crypto";
import { applicationDefault, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { config } from "./config";
import { dataStore, type FirebaseSyncEvent } from "./data-store";

const adminAppName = "splendid-mysql-firestore-sync";
const publishedCollections = new Set([
	"flowers",
	"birds",
	"fish",
	"pets",
	"supplies",
	"promos",
	"stalls",
	"community_posts",
	"market_locations",
]);

export function getFirebaseAdminApp() {
	if (!config.firebaseProjectId) {
		throw new Error("FIREBASE_PROJECT_ID belum diatur.");
	}
	const existing = getApps().find((app) => app.name === adminAppName);
	if (existing) return existing;
	return initializeApp(
		{
			credential: applicationDefault(),
			projectId: config.firebaseProjectId,
			...(config.firebaseStorageBucket ? { storageBucket: config.firebaseStorageBucket } : {}),
		},
		adminAppName,
	);
}

function shouldPublishRecord(payload: Record<string, unknown>): boolean {
	const status = typeof payload.status === "string" ? payload.status.trim().toLowerCase() : "";
	return status === "" || status === "aktif" || status === "active" || status === "published";
}

async function applySyncEvent(firestore: Firestore, event: FirebaseSyncEvent): Promise<void> {
	if (!publishedCollections.has(event.collectionName)) {
		throw new Error(`Koleksi ${event.collectionName} tidak diizinkan untuk sinkronisasi publik.`);
	}
	const reference = firestore.collection(event.collectionName).doc(event.documentId);
	await firestore.runTransaction(async (transaction) => {
		const existing = await transaction.get(reference);
		const existingVersion = existing.exists ? Number(existing.get("_mysqlSyncVersion") ?? 0) : 0;
		if (existingVersion >= Number(event.id)) return;

		const payload = event.payload;
		if (event.operation !== "upsert" || payload === null || !shouldPublishRecord(payload)) {
			transaction.set(reference, {
				_mysqlSyncVersion: Number(event.id),
				_mysqlSyncDeleted: true,
			});
			return;
		}

		transaction.set(reference, {
			...payload,
			id: event.documentId,
			_mysqlSyncVersion: Number(event.id),
			_mysqlSyncDeleted: false,
		});
	});
}

let syncRunning = false;

async function syncBatch(firestore: Firestore): Promise<void> {
	if (syncRunning) return;
	syncRunning = true;
	try {
		const events = await dataStore.claimFirebaseSyncBatch();
		for (const event of events) {
			try {
				await applySyncEvent(firestore, event);
				await dataStore.completeFirebaseSyncEvent(event.id);
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				await dataStore.retryFirebaseSyncEvent(event.id, event.attempts, message);
				console.error(`Sinkronisasi MySQL → Firestore gagal untuk ${event.collectionName}/${event.documentId}: ${message}`);
			}
		}
	} finally {
		syncRunning = false;
	}
}

export function startFirebaseSyncWorker(): () => void {
	if (!config.firebaseSyncEnabled) {
		console.info("Sinkronisasi Firestore nonaktif; set FIREBASE_SYNC_ENABLED=true untuk mengaktifkannya.");
		return () => undefined;
	}

	const firestore = getFirestore(getFirebaseAdminApp());
	const timer = setInterval(() => {
		void syncBatch(firestore).catch((error: unknown) => {
			console.error("Worker sinkronisasi Firestore gagal:", error);
		});
	}, 2000);
	void syncBatch(firestore).catch((error: unknown) => {
		console.error("Worker sinkronisasi Firestore gagal:", error);
	});
	timer.unref();
	return () => clearInterval(timer);
}

export async function uploadFirebaseMedia(
	fileName: string,
	bytes: Buffer,
	contentType: string,
): Promise<string> {
	if (!config.firebaseSyncEnabled || !config.firebaseStorageBucket) {
		throw new Error("Sinkronisasi Firebase Storage belum dikonfigurasi.");
	}
	const token = randomUUID();
	const objectPath = `admin-media/${fileName}`;
	const bucket = getStorage(getFirebaseAdminApp()).bucket(config.firebaseStorageBucket);
	await bucket.file(objectPath).save(bytes, {
		resumable: false,
		metadata: {
			contentType,
			metadata: { firebaseStorageDownloadTokens: token },
		},
	});
	return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(objectPath)}?alt=media&token=${token}`;
}
