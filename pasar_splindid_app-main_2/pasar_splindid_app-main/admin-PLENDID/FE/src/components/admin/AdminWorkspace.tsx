"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
	adminRequest,
	createRecord,
	deleteAdminAccount,
	getAdminAccounts,
	getCurrentAdmin,
	getRecord,
	listRecords,
	removeRecord,
	type AdminAccount,
	type AdminIdentity,
	type AdminRecord,
	updateRecord,
	uploadImage,
} from "@/src/lib/admin-data";

type Field = {
	key: string;
	label: string;
	type?: "text" | "email" | "number" | "currency" | "date" | "image" | "textarea" | "select";
	required?: boolean;
	options?: string[];
};

type CollectionConfig = {
	label: string;
	singular: string;
	fields: Field[];
};

type PageMode = "dashboard" | "list" | "create" | "edit" | "delete" | "settings";

type RouteConfig = {
	title: string;
	mode: PageMode;
	collection?: string;
};

const statusOptions = ["Aktif", "Tidak aktif"];
const categoryOptions = ["Hewan", "Bunga", "Ikan", "Perlengkapan"];
const stallCategories = new Set(["birds", "fish", "pets", "supplies"]);
const discountableCollections = new Set(["flowers", ...stallCategories]);

const collections: Record<string, CollectionConfig> = {
	flowers: {
		label: "Pasar Bunga",
		singular: "Bunga",
		fields: [
			{ key: "name", label: "Nama bunga", required: true },
			{ key: "category", label: "Kategori", type: "select", options: categoryOptions },
			{ key: "price", label: "Harga", type: "currency" },
			{ key: "stock", label: "Stok", type: "number" },
			{ key: "status", label: "Status", type: "select", options: statusOptions },
			{ key: "description", label: "Deskripsi", type: "textarea" },
			{ key: "imageUrl", label: "Foto bunga", type: "image" },
		],
	},
	birds: {
		label: "Pasar Burung",
		singular: "Burung",
		fields: [
			{ key: "name", label: "Nama burung", required: true },
			{ key: "species", label: "Jenis burung" },
			{ key: "category", label: "Kategori", type: "select", options: categoryOptions },
			{ key: "price", label: "Harga", type: "currency" },
			{ key: "stock", label: "Stok", type: "number" },
			{ key: "status", label: "Status", type: "select", options: statusOptions },
			{ key: "description", label: "Deskripsi", type: "textarea" },
			{ key: "imageUrl", label: "Foto burung", type: "image" },
		],
	},
	fish: {
		label: "Pasar Ikan Hias",
		singular: "Ikan hias",
		fields: [
			{ key: "name", label: "Nama ikan", required: true },
			{ key: "species", label: "Jenis ikan" },
			{ key: "category", label: "Kategori", type: "select", options: categoryOptions },
			{ key: "price", label: "Harga", type: "currency" },
			{ key: "stock", label: "Stok", type: "number" },
			{ key: "status", label: "Status", type: "select", options: statusOptions },
			{ key: "description", label: "Deskripsi", type: "textarea" },
			{ key: "imageUrl", label: "Foto ikan", type: "image" },
		],
	},
	pets: {
		label: "Hewan Peliharaan",
		singular: "Hewan peliharaan",
		fields: [
			{ key: "name", label: "Nama hewan", required: true },
			{ key: "species", label: "Jenis hewan" },
			{ key: "category", label: "Kategori", type: "select", options: categoryOptions },
			{ key: "price", label: "Harga", type: "currency" },
			{ key: "stock", label: "Jumlah", type: "number" },
			{ key: "status", label: "Status", type: "select", options: statusOptions },
			{ key: "description", label: "Deskripsi", type: "textarea" },
			{ key: "imageUrl", label: "Foto hewan", type: "image" },
		],
	},
	supplies: {
		label: "Perlengkapan",
		singular: "Barang perlengkapan",
		fields: [
			{ key: "name", label: "Nama barang", required: true },
			{ key: "category", label: "Kategori", type: "select", options: categoryOptions },
			{ key: "price", label: "Harga", type: "currency" },
			{ key: "stock", label: "Stok", type: "number" },
			{ key: "unit", label: "Satuan" },
			{ key: "status", label: "Status", type: "select", options: statusOptions },
			{ key: "description", label: "Deskripsi", type: "textarea" },
			{ key: "imageUrl", label: "Foto perlengkapan", type: "image" },
		],
	},
	promos: {
		label: "Promo",
		singular: "Promo",
		fields: [
			{ key: "name", label: "Nama promo", required: true },
			{ key: "description", label: "Deskripsi promo", type: "textarea", required: true },
			{ key: "discountPercent", label: "Diskon (%)", type: "number", required: true },
			{ key: "startDate", label: "Tanggal mulai", type: "date", required: true },
			{ key: "endDate", label: "Tanggal berakhir", type: "date", required: true },
			{ key: "terms", label: "Syarat dan ketentuan", type: "textarea" },
			{ key: "status", label: "Status", type: "select", options: statusOptions },
			{ key: "imageUrl", label: "Foto/banner promo", type: "image" },
		],
	},
	users: {
		label: "Pengguna",
		singular: "Pengguna",
		fields: [
			{ key: "name", label: "Nama", required: true },
			{ key: "email", label: "Email", type: "email" },
			{ key: "phone", label: "Nomor telepon" },
			{ key: "role", label: "Peran" },
			{ key: "status", label: "Status", type: "select", options: statusOptions },
			{ key: "description", label: "Catatan", type: "textarea" },
		],
	},
	community_posts: {
		label: "Forum Komunitas",
		singular: "Kiriman forum",
		fields: [
			{ key: "title", label: "Judul kiriman", required: true },
			{ key: "author", label: "Nama penulis" },
			{ key: "category", label: "Kategori", type: "select", options: categoryOptions },
			{ key: "content", label: "Isi kiriman", type: "textarea", required: true },
			{ key: "imageUrl", label: "Foto atau gambar", type: "image" },
			{ key: "status", label: "Status", type: "select", options: statusOptions },
		],
	},
	market_locations: {
		label: "Peta Lokasi Pasar",
		singular: "Lokasi pasar",
		fields: [
			{ key: "name", label: "Nama lokasi", required: true },
			{ key: "sector", label: "Blok atau area" },
			{ key: "category", label: "Kategori kios" },
			{ key: "latitude", label: "Garis lintang", type: "number" },
			{ key: "longitude", label: "Garis bujur", type: "number" },
			{ key: "description", label: "Keterangan", type: "textarea" },
		],
	},
};

const routes: Record<string, RouteConfig> = {
	"/": { title: "Dashboard", mode: "dashboard" },
	"/Dashboard": { title: "Dashboard", mode: "dashboard" },
	"/PengelolaanBunga": { title: "Kelola Pasar Bunga", mode: "list", collection: "flowers" },
	"/PengelolaanKategoriBurung": { title: "Kelola Pasar Burung", mode: "list", collection: "birds" },
	"/PengelolaanIkanHias": { title: "Kelola Ikan Hias", mode: "list", collection: "fish" },
	"/PengelolaanPerlengkapan": { title: "Kelola Perlengkapan", mode: "list", collection: "supplies" },
	"/Promo": { title: "Promo", mode: "list", collection: "promos" },
	"/PasarBunga": { title: "Pasar Bunga", mode: "list", collection: "flowers" },
	"/PasarPerlengkapan": { title: "Pasar Perlengkapan", mode: "list", collection: "supplies" },
	"/HewanPeliharaan": { title: "Hewan Peliharaan", mode: "list", collection: "pets" },
	"/User": { title: "Pengguna", mode: "list", collection: "users" },
	"/ForumKomunitas": { title: "Forum Komunitas", mode: "list", collection: "community_posts" },
	"/PetaLokasiPasar": { title: "Peta Lokasi Pasar", mode: "list", collection: "market_locations" },
	"/Pengaturan": { title: "Pengaturan Akun", mode: "settings" },
	"/TambahBunga": { title: "Tambah Bunga", mode: "create", collection: "flowers" },
	"/TambahBurung": { title: "Tambah Burung", mode: "create", collection: "birds" },
	"/TambahIkanHias": { title: "Tambah Ikan Hias", mode: "create", collection: "fish" },
	"/TambahHewanPeliharaan": { title: "Tambah Hewan Peliharaan", mode: "create", collection: "pets" },
	"/TambahBarangPerlengkapan": { title: "Tambah Perlengkapan", mode: "create", collection: "supplies" },
	"/UbahBunga": { title: "Ubah Bunga", mode: "edit", collection: "flowers" },
	"/UbahBurung": { title: "Ubah Burung", mode: "edit", collection: "birds" },
	"/UbahIkanHias": { title: "Ubah Ikan Hias", mode: "edit", collection: "fish" },
	"/UbahHewanPeliharaan": { title: "Ubah Hewan Peliharaan", mode: "edit", collection: "pets" },
	"/UbahBarangPerlengkapan": { title: "Ubah Perlengkapan", mode: "edit", collection: "supplies" },
	"/TambahData": { title: "Tambah Data", mode: "create" },
	"/UbahData": { title: "Ubah Data", mode: "edit" },
	"/KonfirmasiHapusBunga": { title: "Hapus Bunga", mode: "delete", collection: "flowers" },
	"/KonfirmasiHapusBurung": { title: "Hapus Burung", mode: "delete", collection: "birds" },
	"/KonfirmasiHapusIkanHias": { title: "Hapus Ikan Hias", mode: "delete", collection: "fish" },
	"/KonfirmasiHapusHewanPeliharaan": { title: "Hapus Hewan Peliharaan", mode: "delete", collection: "pets" },
	"/KonfirmasiHapusBarang": { title: "Hapus Perlengkapan", mode: "delete", collection: "supplies" },
};

const listPaths: Record<string, string> = {
	flowers: "/PengelolaanBunga",
	birds: "/PengelolaanKategoriBurung",
	fish: "/PengelolaanIkanHias",
	pets: "/HewanPeliharaan",
	supplies: "/PengelolaanPerlengkapan",
	promos: "/Promo",
	users: "/User",
	community_posts: "/ForumKomunitas",
	market_locations: "/PetaLokasiPasar",
};

const createPaths: Record<string, string> = {
	flowers: "/TambahBunga",
	birds: "/TambahBurung",
	fish: "/TambahIkanHias",
	pets: "/TambahHewanPeliharaan",
	supplies: "/TambahBarangPerlengkapan",
};

const editPaths: Record<string, string> = {
	flowers: "/UbahBunga",
	birds: "/UbahBurung",
	fish: "/UbahIkanHias",
	pets: "/UbahHewanPeliharaan",
	supplies: "/UbahBarangPerlengkapan",
};

const deletePaths: Record<string, string> = {
	flowers: "/KonfirmasiHapusBunga",
	birds: "/KonfirmasiHapusBurung",
	fish: "/KonfirmasiHapusIkanHias",
	pets: "/KonfirmasiHapusHewanPeliharaan",
	supplies: "/KonfirmasiHapusBarang",
};

const navigation = [
	{ label: "Dashboard", href: "/Dashboard", icon: "⌂" },
	{ label: "Bunga", href: "/PengelolaanBunga", icon: "✿" },
	{ label: "Burung", href: "/PengelolaanKategoriBurung", icon: "♧" },
	{ label: "Ikan hias", href: "/PengelolaanIkanHias", icon: "≈" },
	{ label: "Hewan peliharaan", href: "/HewanPeliharaan", icon: "♡" },
	{ label: "Perlengkapan", href: "/PengelolaanPerlengkapan", icon: "▤" },
	{ label: "Promo", href: "/Promo", icon: "%" },
	{ label: "Pengguna", href: "/User", icon: "♙" },
	{ label: "Forum komunitas", href: "/ForumKomunitas", icon: "☷" },
	{ label: "Peta lokasi", href: "/PetaLokasiPasar", icon: "⌖" },
	{ label: "Pengaturan", href: "/Pengaturan", icon: "⚙" },
];

function formatCurrency(value: unknown): string {
	const amount = typeof value === "number" ? value : Number(value);
	return Number.isFinite(amount)
		? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount)
		: "—";
}

function formatCurrencyInput(value: string): string {
	const digits = value.replace(/\D/g, "");
	return digits ? new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Number(digits)) : "";
}

function formatQuantity(value: unknown): string {
	const amount = typeof value === "number" ? value : Number(value);
	return Number.isFinite(amount) ? new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 }).format(amount) : "—";
}

const imageFieldKeys = ["imageUrl", "image_url", "image", "photoUrl", "photo_url", "photo", "gambar", "foto"];

function isImageFieldKey(key: string): boolean {
	return imageFieldKeys.includes(key) || /(image|photo|foto|gambar|img)/i.test(key);
}

function imageSource(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const source = value.trim();
	if (/^data:image\/(png|jpeg|jpg|webp|gif|avif|bmp);base64,/i.test(source)) {
		return source.replace(/^data:image\/jpg;/i, "data:image/jpeg;");
	}
	if (source.startsWith("iVBORw0KGgo")) return `data:image/png;base64,${source}`;
	if (source.startsWith("/9j/")) return `data:image/jpeg;base64,${source}`;
	if (source.startsWith("R0lGOD")) return `data:image/gif;base64,${source}`;
	if (source.startsWith("UklGR")) return `data:image/webp;base64,${source}`;
	const normalized = source.replaceAll("\\", "/");
	let path = normalized;
	let suffix = "";
	let localHost = false;
	if (normalized.startsWith("//") || /^https?:\/\//i.test(normalized)) {
		try {
			const url = new URL(normalized.startsWith("//") ? `https:${normalized}` : normalized);
			path = url.pathname;
			suffix = `${url.search}${url.hash}`;
			localHost = ["localhost", "127.0.0.1", "0.0.0.0", "::1"].includes(url.hostname.toLowerCase());
			if (!localHost && !/(?:^|\/)api\/media\//i.test(path)) return normalized;
		} catch {
			return null;
		}
	} else {
		const suffixStart = normalized.search(/[?#]/);
		if (suffixStart >= 0) {
			path = normalized.slice(0, suffixStart);
			suffix = normalized.slice(suffixStart);
		}
	}
	const pathOnly = path.split(/[?#]/, 1)[0] ?? "";
	const mediaPath = /(?:^|\/)(?:api\/)?media\/(.+)$/i.exec(pathOnly);
	const uploadPath = /(?:^|\/)(?:BE\/)?(?:(?:src|dist)\/)?uploads\/(.+)$/i.exec(pathOnly);
	const localPath = mediaPath?.[1] ?? (localHost ? uploadPath?.[1] : null) ?? uploadPath?.[1];
	if (localPath && !localPath.split("/").some((part) => !part || part === "." || part === "..")) {
		const encodedPath = localPath.split("/").map((part) => {
			try {
				return encodeURIComponent(decodeURIComponent(part));
			} catch {
				return encodeURIComponent(part);
			}
		}).join("/");
		return `/api/media/${encodedPath}${suffix}`;
	}
	if (normalized.startsWith("/") && !normalized.startsWith("//")) {
		if (pathOnly.split("/").includes("..")) return null;
		if (/\.(png|jpe?g|webp|gif|avif|bmp)(?:$|[?#])/i.test(normalized)) return normalized;
		return normalized;
	}
	const relativePath = normalized.replace(/^(\.\/)+/, "");
	if (!relativePath.split(/[?#]/, 1)[0]?.split("/").includes("..") && /\.(png|jpe?g|webp|gif|avif|bmp)(?:$|[?#])/i.test(relativePath)) {
		return `/${relativePath}`;
	}
	return null;
}

function isImageSource(value: unknown): value is string {
	return imageSource(value) !== null;
}

function recordImageSource(record: AdminRecord): string | null {
	for (const key of imageFieldKeys) {
		const source = imageSource(record[key]);
		if (source) return source;
	}
	for (const [key, value] of Object.entries(record)) {
		if (!isImageFieldKey(key)) continue;
		const source = imageSource(value);
		if (source) return source;
	}
	return null;
}

function formatDate(value: unknown): string {
	if (typeof value !== "string") return "—";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

function primaryText(record: AdminRecord): string {
	const value = record.name ?? record.title ?? record.email ?? record.id;
	return typeof value === "string" ? value : String(value ?? "Tanpa nama");
}

function displayValue(value: unknown): string {
	if (value === null || value === undefined || value === "") return "—";
	if (typeof value === "object") return JSON.stringify(value);
	return String(value);
}

function toEditorPath(collection: string, id: string): string {
	const path = editPaths[collection] ?? "/UbahData";
	const params = new URLSearchParams({ id });
	if (!editPaths[collection]) params.set("collection", collection);
	return `${path}?${params.toString()}`;
}

function listPathWithStall(collection: string, stallId: string): string {
	const path = listPaths[collection] ?? "/Dashboard";
	return stallCategories.has(collection) && stallId
		? `${path}?${new URLSearchParams({ stallId }).toString()}`
		: path;
}

function belongsToStall(item: AdminRecord, stall: AdminRecord | undefined): boolean {
	if (!stall) return false;
	if (item.stallId === stall.id) return true;
	return !item.stallId && Number(stall.number) === 1;
}

function stallNumber(stall: AdminRecord): number {
	const number = Number(stall.number);
	return Number.isInteger(number) && number > 0 ? number : 0;
}

function localDateKey(): string {
	const now = new Date();
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function getActivePromoPercent(promos: AdminRecord[], today = localDateKey()): number {
	const active = promos
		.filter((promo) => {
			if (String(promo.status).toLocaleLowerCase("id-ID") !== "aktif") return false;
			const startDate = typeof promo.startDate === "string" ? promo.startDate : "";
			const endDate = typeof promo.endDate === "string" ? promo.endDate : "";
			return (!startDate || startDate <= today) && (!endDate || endDate >= today);
		})
		.sort((first, second) => String(second.updatedAt ?? second.createdAt ?? "").localeCompare(String(first.updatedAt ?? first.createdAt ?? "")))[0];
	const percent = Number(active?.discountPercent);
	return Number.isFinite(percent) && percent > 0 && percent <= 100 ? percent : 0;
}

function promoStatusLabel(promo: AdminRecord, today: string): string {
	if (String(promo.status).toLocaleLowerCase("id-ID") !== "aktif") return displayValue(promo.status);
	if (!today) return displayValue(promo.status);
	if (typeof promo.startDate === "string" && promo.startDate > today) return "Terjadwal";
	if (typeof promo.endDate === "string" && promo.endDate < today) return "Berakhir";
	return "Aktif";
}

function promoPeriodsOverlap(first: AdminRecord, second: Record<string, unknown>): boolean {
	const firstStart = typeof first.startDate === "string" ? first.startDate : "0000-01-01";
	const firstEnd = typeof first.endDate === "string" ? first.endDate : "9999-12-31";
	const secondStart = typeof second.startDate === "string" ? second.startDate : "0000-01-01";
	const secondEnd = typeof second.endDate === "string" ? second.endDate : "9999-12-31";
	return firstStart <= secondEnd && secondStart <= firstEnd;
}

function csvValue(value: unknown): string {
	const text = typeof value === "object" && value !== null ? JSON.stringify(value) : String(value ?? "");
	return `"${text.replaceAll('"', '""')}"`;
}

function Button({
	children,
	onClick,
	variant = "secondary",
	type = "button",
	disabled = false,
}: {
	children: React.ReactNode;
	onClick?: () => void;
	variant?: "primary" | "secondary" | "danger" | "quiet";
	type?: "button" | "submit";
	disabled?: boolean;
}) {
	const style = {
		primary: "bg-emerald-600 text-white hover:bg-emerald-700",
		secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
		danger: "bg-rose-600 text-white hover:bg-rose-700",
		quiet: "text-slate-600 hover:bg-slate-100",
	}[variant];
	return (
		<button
			type={type}
			disabled={disabled}
			onClick={onClick}
			className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${style}`}
		>
			{children}
		</button>
	);
}

function FieldInput({
	field,
	value,
	onChange,
}: {
	field: Field;
	value: string;
	onChange: (value: string) => void;
}) {
	const [uploadError, setUploadError] = useState("");
	const className = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100";
	if (field.type === "image") {
		const inputId = `field-${field.key}`;
		return (
			<div className="space-y-2 text-sm font-medium text-slate-700">
				<label className="block" htmlFor={inputId}>{field.label}</label>
				{imageSource(value) && <Image src={imageSource(value)!} alt={`Pratinjau ${field.label.toLocaleLowerCase("id-ID")}`} width={640} height={480} unoptimized className="h-auto max-h-56 w-auto max-w-full rounded-xl border border-slate-200 object-contain" />}
				<input
					id={inputId}
					type="file"
					accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp"
					className={`${className} file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-800`}
					onChange={(event) => {
						const input = event.currentTarget;
						const file = input.files?.[0];
						if (!file) return;
						if (!["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif", "image/bmp"].includes(file.type)) {
							setUploadError("Pilih gambar PNG, JPG, WebP, GIF, AVIF, atau BMP.");
							input.value = "";
							return;
						}
						if (file.size > 5 * 1024 * 1024) {
							setUploadError("Ukuran gambar maksimal 5 MB.");
							input.value = "";
							return;
						}
						setUploadError("");
						const reader = new FileReader();
						reader.onload = () => {
							input.value = "";
							if (typeof reader.result !== "string") {
								setUploadError("Gambar gagal dibaca. Coba pilih file lain.");
								return;
							}
							onChange(reader.result);
						};
						reader.onerror = () => {
							input.value = "";
							setUploadError("Gambar gagal dibaca. Coba pilih file lain.");
						};
						reader.readAsDataURL(file);
					}}
				/>
				<p className="text-xs font-normal text-slate-500">PNG, JPG, WebP, GIF, AVIF, atau BMP · maksimal 5 MB</p>
				<p className="text-xs font-normal text-slate-500">Gambar diunggah saat data disimpan.</p>
				{uploadError && <p role="alert" className="text-xs font-normal text-rose-700">{uploadError}</p>}
				{value && <button type="button" onClick={() => { onChange(""); setUploadError(""); }} className="text-xs font-semibold text-rose-700 hover:underline">Hapus gambar</button>}
			</div>
		);
	}
	if (field.type === "currency") {
		return (
			<label className="block space-y-1.5 text-sm font-medium text-slate-700" htmlFor={`field-${field.key}`}>
				<span>{field.label}{field.required ? " *" : ""}</span>
				<div className="flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-100">
					<span className="pl-3.5 text-sm text-slate-500">Rp</span>
					<input
						id={`field-${field.key}`}
						type="text"
						inputMode="numeric"
						maxLength={15}
						className="w-full rounded-xl bg-transparent px-2 py-3 text-sm text-slate-800 outline-none"
						placeholder="0"
						value={formatCurrencyInput(value)}
						required={field.required}
						onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 12))}
					/>
				</div>
			</label>
		);
	}
	return (
		<label className="block space-y-1.5 text-sm font-medium text-slate-700" htmlFor={`field-${field.key}`}>
			<span>{field.label}{field.required ? " *" : ""}</span>
			{field.type === "textarea" ? (
				<textarea
					id={`field-${field.key}`}
					className={`${className} min-h-28 resize-y`}
					value={value}
					required={field.required}
					onChange={(event) => onChange(event.target.value)}
				/>
			) : field.type === "select" ? (
				<select
					id={`field-${field.key}`}
					className={className}
					value={value}
					required={field.required}
					onChange={(event) => onChange(event.target.value)}
				>
					<option value="">Pilih {field.label.toLowerCase()}</option>
					{value && !(field.options ?? []).includes(value) && <option value={value}>{value}</option>}
					{(field.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
				</select>
			) : (
				<input
					id={`field-${field.key}`}
					type={field.type ?? "text"}
					className={className}
					value={value}
					required={field.required}
					min={field.key === "discountPercent" ? 1 : field.type === "number" ? 0 : undefined}
					max={field.key === "stock" ? 10000 : field.key === "discountPercent" ? 100 : undefined}
					step={field.key === "stock" ? 1 : field.type === "number" ? "any" : undefined}
					onChange={(event) => onChange(event.target.value)}
				/>
			)}
			{field.key === "stock" && <span className="block text-xs font-normal text-slate-500">Jumlah harus bilangan bulat, maksimal 10.000.</span>}
		</label>
	);
}

export default function AdminWorkspace() {
	const pathname = usePathname();
	const router = useRouter();
	const route = routes[pathname] ?? { title: "Data", mode: "list" as const };
	const [queryCollection, setQueryCollection] = useState("");
	const collectionName = route.collection ?? queryCollection;
	const collection = collections[collectionName];
	const [records, setRecords] = useState<AdminRecord[]>([]);
	const [loadedKey, setLoadedKey] = useState("");
	const [pageError, setPageError] = useState("");
	const [query, setQuery] = useState("");
	const [statusFilter, setStatusFilter] = useState("all");
	const [pageSize, setPageSize] = useState(10);
	const [page, setPage] = useState(1);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const [recordId, setRecordId] = useState("");
	const [stallId, setStallId] = useState("");
	const [stalls, setStalls] = useState<AdminRecord[]>([]);
	const [loadedStallsKey, setLoadedStallsKey] = useState("");
	const [routeContextPath, setRouteContextPath] = useState<string | null>(null);
	const [isCreatingStall, setIsCreatingStall] = useState(false);
	const [isAddingStall, setIsAddingStall] = useState(false);
	const [newStallName, setNewStallName] = useState("");
	const [newStallPhoto, setNewStallPhoto] = useState("");
	const [isUploadingStallPhoto, setIsUploadingStallPhoto] = useState(false);
	const [stallToDelete, setStallToDelete] = useState<AdminRecord | null>(null);
	const [isDeletingStall, setIsDeletingStall] = useState(false);
	const [record, setRecord] = useState<AdminRecord | null>(null);
	const [formValues, setFormValues] = useState<Record<string, string>>({});
	const [extraJson, setExtraJson] = useState("{}");
	const [formError, setFormError] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [isUploadingImage, setIsUploadingImage] = useState(false);
	const [reloadKey, setReloadKey] = useState(0);
	const [toast, setToast] = useState("");
	const [detailRecord, setDetailRecord] = useState<AdminRecord | null>(null);
	const [deleteTarget, setDeleteTarget] = useState<AdminRecord | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [dashboardCounts, setDashboardCounts] = useState<Record<string, number>>({});
	const [dashboardError, setDashboardError] = useState("");
	const [promoDiscountPercent, setPromoDiscountPercent] = useState(0);
	const [localToday, setLocalToday] = useState("");
	const [currentAdmin, setCurrentAdmin] = useState<AdminIdentity | null>(null);
	const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
	const [profileName, setProfileName] = useState("");
	const [profileRecord, setProfileRecord] = useState<AdminRecord | null>(null);
	const [newAdmin, setNewAdmin] = useState({ name: "", email: "", password: "" });
	const [passwordChange, setPasswordChange] = useState({ currentPassword: "", newPassword: "" });
	const [settingsBusy, setSettingsBusy] = useState(false);
	const [notificationsEnabled, setNotificationsEnabled] = useState(true);
	const [darkMode, setDarkMode] = useState(false);
	const isStallCollection = stallCategories.has(collectionName);
	const isStallList = route.mode === "list" && isStallCollection;
	const stallLoadKey = `${collectionName}:${reloadKey}`;
	const routeContextReady = routeContextPath === pathname;
	const selectedStall = stalls.find((item) => item.id === stallId && item.category === collectionName);
	const orderedStalls = stalls.filter((item) => item.category === collectionName).sort((first, second) => stallNumber(first) - stallNumber(second));
	const nextStallNumber = Math.max(0, ...orderedStalls.map(stallNumber)) + 1;
	const pageLoadKey = `${pathname}:${reloadKey}:${recordId}:${collectionName}:${stallId}`;
	const isLoading = (loadedKey !== pageLoadKey || (isStallCollection && loadedStallsKey !== stallLoadKey)) && ["list", "edit", "delete", "dashboard", "settings"].includes(route.mode);

	useEffect(() => {
		let active = true;
		const syncStallFromUrl = () => setStallId(new URLSearchParams(window.location.search).get("stallId") ?? "");
		const params = new URLSearchParams(window.location.search);
		const message = window.sessionStorage.getItem("splendid-admin-flash");
		if (message) window.sessionStorage.removeItem("splendid-admin-flash");
		void Promise.resolve().then(() => {
			if (!active) return;
			if (message && window.localStorage.getItem("splendid-admin-notifications") !== "false") {
				setToast(message);
				window.setTimeout(() => setToast(""), 3500);
			}
			setRecordId(params.get("id") ?? "");
			setQueryCollection(params.get("collection") ?? "");
			setStallId(params.get("stallId") ?? "");
			setQuery("");
			setStatusFilter("all");
			setPage(1);
			setSelectedIds([]);
			setRecord(null);
			setPageError("");
			setFormError("");
			setRouteContextPath(pathname);
		});
		window.addEventListener("popstate", syncStallFromUrl);
		return () => {
			active = false;
			window.removeEventListener("popstate", syncStallFromUrl);
		};
	}, [pathname]);

	useEffect(() => {
		let active = true;
		void getCurrentAdmin()
			.then((admin) => { if (active) setCurrentAdmin(admin); })
			.catch(() => {});
		return () => { active = false; };
	}, []);

	useEffect(() => {
		let timer = 0;
		const updateDate = () => {
			setLocalToday(localDateKey());
			const now = new Date();
			const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
			timer = window.setTimeout(updateDate, nextMidnight - now.getTime() + 1000);
		};
		updateDate();
		return () => window.clearTimeout(timer);
	}, []);

	useEffect(() => {
		if (!localToday) return;
		let active = true;
		void listRecords("promos")
			.then((promos) => { if (active) setPromoDiscountPercent(getActivePromoPercent(promos, localToday)); })
			.catch(() => {});
		return () => { active = false; };
	}, [localToday]);

	useEffect(() => {
		if (!isStallCollection) return;
		let active = true;
		void listRecords("stalls")
			.then((data) => {
				if (active) {
					setStalls(data.filter((item) => item.category === collectionName));
					setPageError("");
				}
			})
			.catch((error: unknown) => { if (active) setPageError(error instanceof Error ? error.message : "Daftar stan gagal dimuat."); })
			.finally(() => { if (active) setLoadedStallsKey(stallLoadKey); });
		return () => { active = false; };
	}, [collectionName, isStallCollection, stallLoadKey]);

	useEffect(() => {
		if (!collectionName || route.mode !== "list") return;
		let active = true;
		void listRecords(collectionName)
			.then((data) => { if (active) { setRecords(data); setPageError(""); } })
			.catch((error: unknown) => { if (active) setPageError(error instanceof Error ? error.message : "Data gagal dimuat."); })
			.finally(() => { if (active) setLoadedKey(pageLoadKey); });
		return () => { active = false; };
	}, [collectionName, pageLoadKey, route.mode]);

	useEffect(() => {
		if (collectionName !== "users" || route.mode !== "list") return;
		let active = true;
		void getAdminAccounts()
			.then((accounts) => { if (active) setAdminAccounts(accounts); })
			.catch((error: unknown) => { if (active) setPageError(error instanceof Error ? error.message : "Daftar akun admin gagal dimuat."); });
		return () => { active = false; };
	}, [collectionName, pageLoadKey, route.mode]);

	useEffect(() => {
		if (route.mode !== "edit" && route.mode !== "delete") return;
		if (isStallCollection && (!routeContextReady || !selectedStall)) {
			void Promise.resolve().then(() => {
				setRecord(null);
				setLoadedKey(pageLoadKey);
			});
			return;
		}
		if (!collectionName || !recordId) {
			void Promise.resolve().then(() => {
				setRecord(null);
				setLoadedKey(pageLoadKey);
			});
			return;
		}
		let active = true;
		void getRecord(collectionName, recordId)
			.then((value) => {
				if (!active) return;
				if (isStallCollection && !belongsToStall(value, selectedStall)) {
					setRecord(null);
					setPageError("Data ini tidak berada di stan yang dipilih.");
					return;
				}
				setRecord(value);
				setPageError("");
				if (route.mode === "edit" && collection) {
					const known = new Set([...collection.fields.map((field) => field.key), ...imageFieldKeys]);
					const savedImage = recordImageSource(value);
					setFormValues(Object.fromEntries(collection.fields.map((field) => [field.key, field.type === "image" ? savedImage ?? "" : displayValue(value[field.key]).replace(/^—$/, "")])));
					const extra = Object.fromEntries(Object.entries(value).filter(([key]) => !known.has(key) && !isImageFieldKey(key) && !["id", "createdAt", "updatedAt"].includes(key)));
					setExtraJson(JSON.stringify(extra, null, 2));
				}
			})
			.catch((error: unknown) => { if (active) setPageError(error instanceof Error ? error.message : "Data tidak ditemukan."); })
			.finally(() => { if (active) setLoadedKey(pageLoadKey); });
		return () => { active = false; };
	}, [collection, collectionName, isStallCollection, pageLoadKey, recordId, route.mode, routeContextReady, selectedStall]);

	useEffect(() => {
		if (route.mode !== "dashboard") return;
		let active = true;
		void Promise.all(Object.keys(collections).map(async (key) => [key, await listRecords(key)] as const))
			.then((results) => {
				if (active) { setDashboardCounts(Object.fromEntries(results.map(([key, data]) => [key, data.length]))); setDashboardError(""); }
			})
			.catch((error: unknown) => {
				if (active) setDashboardError(error instanceof Error ? error.message : "Ringkasan gagal dimuat.");
			})
			.finally(() => { if (active) setLoadedKey(pageLoadKey); });
		return () => { active = false; };
	}, [pageLoadKey, route.mode]);

	useEffect(() => {
		if (route.mode !== "settings") return;
		let active = true;
		void Promise.all([getCurrentAdmin(), listRecords("admin_profiles")])
			.then(([admin, profiles]) => {
				if (!active) return;
				const profile = profiles.find((item) => item.email === admin.email) ?? null;
				setCurrentAdmin(admin);
				setProfileRecord(profile);
				setProfileName(typeof profile?.name === "string" ? profile.name : admin.name ?? admin.email.split("@")[0] ?? "Admin");
			})
			.catch((error: unknown) => {
				if (active) setPageError(error instanceof Error ? error.message : "Pengaturan gagal dimuat.");
			})
			.finally(() => { if (active) { setSettingsBusy(false); setLoadedKey(pageLoadKey); } });
		return () => { active = false; };
	}, [pageLoadKey, route.mode]);

	useEffect(() => {
		if (route.mode !== "create" && route.mode !== "edit") return;
		void Promise.resolve().then(() => {
			setFormValues(route.mode === "create" ? { status: "Aktif" } : {});
			setExtraJson("{}");
			setIsUploadingImage(false);
		});
	}, [collectionName, pathname, route.mode]);

	useEffect(() => {
		const notificationValue = window.localStorage.getItem("splendid-admin-notifications");
		const darkValue = window.localStorage.getItem("splendid-admin-dark-mode");
		void Promise.resolve().then(() => {
			if (notificationValue !== null) setNotificationsEnabled(notificationValue === "true");
			if (darkValue !== null) {
				const enabled = darkValue === "true";
				setDarkMode(enabled);
				document.documentElement.classList.toggle("dark", enabled);
			}
		});
	}, []);

	const title = useMemo(() => {
		if ((pathname === "/TambahData" || pathname === "/UbahData") && collection) {
			return `${route.mode === "create" ? "Tambah" : "Ubah"} ${collection.singular}`;
		}
		return route.title;
	}, [collection, pathname, route.mode, route.title]);

	const scopedRecords = useMemo(
		() => isStallCollection ? records.filter((item) => belongsToStall(item, selectedStall)) : records,
		[isStallCollection, records, selectedStall],
	);
	const filteredRecords = useMemo(() => {
		const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");
		return scopedRecords.filter((item) => {
			const matchesQuery = !normalizedQuery || JSON.stringify(item).toLocaleLowerCase("id-ID").includes(normalizedQuery);
			const status = typeof item.status === "string" ? item.status.toLocaleLowerCase("id-ID") : "";
			const matchesStatus = statusFilter === "all" || status === statusFilter;
			return matchesQuery && matchesStatus;
		});
	}, [query, scopedRecords, statusFilter]);

	const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
	const pageRecords = filteredRecords.slice((page - 1) * pageSize, page * pageSize);
	const allVisibleSelected = pageRecords.length > 0 && pageRecords.every((item) => selectedIds.includes(item.id));

	function showNotice(message: string, preserveForNavigation = false) {
		if (preserveForNavigation) window.sessionStorage.setItem("splendid-admin-flash", message);
		if (window.localStorage.getItem("splendid-admin-notifications") === "false") return;
		setToast(message);
		window.setTimeout(() => setToast(""), 3500);
	}

	function setActiveStall(nextStallId: string) {
		const params = new URLSearchParams(window.location.search);
		if (nextStallId) params.set("stallId", nextStallId);
		else params.delete("stallId");
		window.history.pushState(null, "", `${pathname}${params.size ? `?${params.toString()}` : ""}`);
		setStallId(nextStallId);
		setQuery("");
		setStatusFilter("all");
		setPage(1);
		setSelectedIds([]);
	}

	async function addStall(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const name = newStallName.trim();
		if (!isStallCollection || isCreatingStall || !name) return;
		setIsCreatingStall(true);
		setPageError("");
		try {
			const currentStalls = await listRecords("stalls");
			const categoryStalls = currentStalls.filter((item) => item.category === collectionName);
			const nextNumber = Math.max(0, ...categoryStalls.map(stallNumber)) + 1;
			let photoUrl = newStallPhoto.trim();
			if (photoUrl.startsWith("data:image/")) {
				setIsUploadingStallPhoto(true);
				photoUrl = await uploadImage(photoUrl);
			}
			const created = await createRecord("stalls", {
				category: collectionName,
				number: nextNumber,
				name,
				...(photoUrl ? { photoUrl } : {}),
			});
			setStalls(categoryStalls.concat(created));
			setLoadedStallsKey(stallLoadKey);
			setIsAddingStall(false);
			setNewStallName("");
			setNewStallPhoto("");
			setActiveStall(created.id);
			showNotice(`${name} berhasil ditambahkan sebagai Stan ${nextNumber}.`);
		} catch (error) {
			setPageError(error instanceof Error ? error.message : "Stan gagal ditambahkan.");
		} finally {
			setIsCreatingStall(false);
			setIsUploadingStallPhoto(false);
		}
	}

	async function deleteStall(stall: AdminRecord) {
		if (isDeletingStall) return;
		const stallCategory = typeof stall.category === "string" ? stall.category : "";
		if (!stallCategories.has(stallCategory) || stallCategory !== collectionName) {
			setStallToDelete(null);
			return;
		}
		setIsDeletingStall(true);
		setPageError("");
		try {
			const products = await listRecords(stallCategory);
			if (products.some((item) => belongsToStall(item, stall))) {
				setStallToDelete(null);
				setPageError("Stan masih berisi barang. Hapus semua barang di dalam stan sebelum menghapus stan.");
				setReloadKey((current) => current + 1);
				return;
			}
			await removeRecord("stalls", stall.id);
			setStalls((current) => current.filter((item) => item.id !== stall.id));
			setStallToDelete(null);
			showNotice(`${stall.name || `Stan ${stallNumber(stall)}`} berhasil dihapus.`);
		} catch (error) {
			setPageError(error instanceof Error ? error.message : "Stan gagal dihapus.");
		} finally {
			setIsDeletingStall(false);
		}
	}

	function openCreate() {
		const destination = createPaths[collectionName] ?? "/TambahData";
		const params = new URLSearchParams();
		if (!createPaths[collectionName]) params.set("collection", collectionName);
		if (isStallCollection && selectedStall) params.set("stallId", selectedStall.id);
		router.push(params.size ? `${destination}?${params.toString()}` : destination);
	}

	function editUrl(id: string) {
		const destination = toEditorPath(collectionName, id);
		if (!isStallCollection || !selectedStall) return destination;
		return `${destination}&${new URLSearchParams({ stallId: selectedStall.id }).toString()}`;
	}

	function requestDelete(item: AdminRecord) {
		if (!canDeleteRecords) return;
		const confirmationPath = deletePaths[collectionName];
		if (confirmationPath) {
			const params = new URLSearchParams({ id: item.id });
			if (isStallCollection && selectedStall) params.set("stallId", selectedStall.id);
			router.push(`${confirmationPath}?${params.toString()}`);
			return;
		}
		setDeleteTarget(item);
	}

	async function performDelete(item: AdminRecord) {
		if (!collectionName || !canDeleteRecords) return;
		setIsDeleting(true);
		try {
			await removeRecord(collectionName, item.id);
			if (collectionName === "promos") await refreshPromoDiscount();
			if (route.mode === "delete") {
				router.replace(listPathWithStall(collectionName, selectedStall?.id ?? ""));
			} else {
				setRecords((current) => current.filter((entry) => entry.id !== item.id));
				setSelectedIds((current) => current.filter((id) => id !== item.id));
				setDeleteTarget(null);
				showNotice(`${primaryText(item)} berhasil dihapus.`);
			}
		} catch (error) {
			setPageError(error instanceof Error ? error.message : "Data gagal dihapus.");
		} finally {
			setIsDeleting(false);
		}
	}

	async function deleteSelected() {
		if (!collectionName || !canDeleteRecords || selectedIds.length === 0) return;
		setIsDeleting(true);
		try {
			await Promise.all(selectedIds.map((id) => removeRecord(collectionName, id)));
			if (collectionName === "promos") await refreshPromoDiscount();
			setRecords((current) => current.filter((item) => !selectedIds.includes(item.id)));
			setSelectedIds([]);
			setDeleteTarget(null);
			showNotice(`${selectedIds.length} data berhasil dihapus.`);
		} catch (error) {
			setPageError(error instanceof Error ? error.message : "Sebagian data gagal dihapus.");
			setReloadKey((current) => current + 1);
		} finally {
			setIsDeleting(false);
		}
	}

	function exportCsv() {
		const keys = Array.from(new Set(filteredRecords.flatMap((item) => Object.keys(item))));
		const csv = [keys.map(csvValue).join(","), ...filteredRecords.map((item) => keys.map((key) => csvValue(item[key])).join(","))].join("\r\n");
		const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement("a");
		anchor.href = url;
		anchor.download = `${collectionName || "data"}-${new Date().toISOString().slice(0, 10)}.csv`;
		anchor.click();
		URL.revokeObjectURL(url);
	}

	function toggleSelect(id: string) {
		setSelectedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
	}

	function toggleSelectVisible() {
		setSelectedIds((current) => allVisibleSelected
			? current.filter((id) => !pageRecords.some((item) => item.id === id))
			: Array.from(new Set([...current, ...pageRecords.map((item) => item.id)])));
	}

	async function refreshPromoDiscount() {
		try {
			setPromoDiscountPercent(getActivePromoPercent(await listRecords("promos")));
		} catch {
			// Keep the last known discount when the promo list is temporarily unavailable.
		}
	}

	async function handleRecordSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!collectionName || !collection) return;
		if (isStallCollection && (!routeContextReady || !selectedStall)) {
			setFormError("Pilih stan terlebih dahulu untuk mengelola data.");
			return;
		}
		if (isUploadingImage) {
			setFormError("Tunggu sampai gambar selesai diunggah.");
			return;
		}
		setFormError("");
		let extra: Record<string, unknown>;
		try {
			const parsed: unknown = JSON.parse(extraJson || "{}");
			if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("Data tambahan harus berupa objek JSON.");
			extra = parsed as Record<string, unknown>;
		} catch {
			setFormError("Data tambahan harus berupa JSON yang valid berbentuk objek.");
			return;
		}

		const payload: Record<string, unknown> = { ...extra };
		if (isStallCollection && selectedStall) payload.stallId = selectedStall.id;
		for (const field of collection.fields) {
			const value = formValues[field.key]?.trim() ?? "";
			if (field.required && !value) {
				setFormError(`${field.label} wajib diisi.`);
				return;
			}
			if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
				setFormError(`${field.label} harus menggunakan format email yang valid.`);
				return;
			}
			if ((field.type === "number" || field.type === "currency") && value && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
				setFormError(`${field.label} harus berupa angka nol atau lebih.`);
				return;
			}
			if (field.key === "discountPercent" && value && (Number(value) < 1 || Number(value) > 100)) {
				setFormError("Diskon harus berupa persentase antara 1% dan 100%.");
				return;
			}
			if (field.type === "date" && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
				setFormError(`${field.label} tidak valid.`);
				return;
			}
			if (field.key === "stock" && value && (!Number.isInteger(Number(value)) || Number(value) > 10000)) {
				setFormError(`${field.label} harus berupa bilangan bulat antara 0 dan 10.000.`);
				return;
			}
			if (field.type === "image" && value && !isImageSource(value)) {
				setFormError(`${field.label} harus berupa gambar PNG, JPG, WebP, atau GIF yang valid.`);
				return;
			}
			if (!value) {
				if (field.type === "image" && route.mode === "edit") payload[field.key] = "";
				continue;
			}
			payload[field.key] = field.type === "number" || field.type === "currency" ? Number(value) : value;
		}
		if (collectionName === "promos" && String(payload.startDate) > String(payload.endDate)) {
			setFormError("Tanggal berakhir harus sama dengan atau setelah tanggal mulai.");
			return;
		}
		setIsSaving(true);
		try {
			const imageField = collection.fields.find((field) => field.type === "image");
			const pendingImage = imageField ? payload[imageField.key] : undefined;
			if (imageField && typeof pendingImage === "string" && pendingImage.startsWith("data:image/")) {
				setIsUploadingImage(true);
				const imageUrl = await uploadImage(pendingImage);
				payload[imageField.key] = imageUrl;
				setFormValues((current) => ({ ...current, [imageField.key]: imageUrl }));
			}
			if (collectionName === "promos" && payload.status === "Aktif") {
				const promos = await listRecords("promos");
				await Promise.all(promos
					.filter((promo) => promo.id !== recordId && String(promo.status).toLocaleLowerCase("id-ID") === "aktif" && promoPeriodsOverlap(promo, payload))
					.map((promo) => updateRecord("promos", promo.id, { status: "Tidak aktif" })));
			}
			if (route.mode === "edit" && recordId) {
				await updateRecord(collectionName, recordId, payload);
				showNotice(`${collection.singular} berhasil diperbarui.`, true);
			} else {
				await createRecord(collectionName, payload);
				showNotice(`${collection.singular} berhasil ditambahkan.`, true);
			}
			if (collectionName === "promos") await refreshPromoDiscount();
			router.push(listPathWithStall(collectionName, selectedStall?.id ?? ""));
		} catch (error) {
			setFormError(error instanceof Error ? error.message : "Data gagal disimpan.");
		} finally {
			setIsSaving(false);
			setIsUploadingImage(false);
		}
	}

	async function saveProfile(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!currentAdmin || !profileName.trim()) return;
		setSettingsBusy(true);
		try {
			const payload = { email: currentAdmin.email, name: profileName.trim() };
			const saved = profileRecord
				? await updateRecord("admin_profiles", profileRecord.id, payload)
				: await createRecord("admin_profiles", payload);
			setProfileRecord(saved);
			showNotice("Profil admin berhasil disimpan.");
		} catch (error) {
			setPageError(error instanceof Error ? error.message : "Profil gagal disimpan.");
		} finally {
			setSettingsBusy(false);
		}
	}

	async function registerAdmin(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPageError("");
		const name = newAdmin.name.trim();
		const email = newAdmin.email.trim();
		if (name.length < 2) {
			setPageError("Nama harus terdiri dari minimal 2 karakter.");
			return;
		}
		if (name.length > 120) {
			setPageError("Nama tidak boleh lebih dari 120 karakter.");
			return;
		}
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
			setPageError("Masukkan alamat email yang valid (maksimal 254 karakter).");
			return;
		}
		if (newAdmin.password.length < 12 || newAdmin.password.length > 128) {
			setPageError("Kata sandi sementara harus terdiri dari 12 sampai 128 karakter.");
			return;
		}
		setSettingsBusy(true);
		try {
			const result = await adminRequest<{ user: AdminAccount }>("/auth/register", { method: "POST", body: JSON.stringify({ ...newAdmin, name, email }) });
			setAdminAccounts((accounts) => [...accounts, result.user]);
			setNewAdmin({ name: "", email: "", password: "" });
			showNotice("Akun admin baru berhasil dibuat.");
		} catch (error) {
			setPageError(error instanceof Error ? error.message : "Akun admin gagal dibuat.");
		} finally {
			setSettingsBusy(false);
		}
	}

	async function deleteAdmin(account: AdminAccount) {
		if (currentAdmin?.role !== "super_admin" || account.role !== "admin" || account.email === currentAdmin.email) return;
		if (!window.confirm(`Hapus akun admin ${account.email}? Akun tersebut tidak dapat masuk lagi.`)) return;
		setPageError("");
		setSettingsBusy(true);
		try {
			await deleteAdminAccount(account.id);
			setAdminAccounts((accounts) => accounts.filter((item) => item.id !== account.id));
			showNotice("Akun admin berhasil dihapus.");
		} catch (error) {
			setPageError(error instanceof Error ? error.message : "Akun admin gagal dihapus.");
		} finally {
			setSettingsBusy(false);
		}
	}

	async function changePassword(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSettingsBusy(true);
		try {
			await adminRequest<void>("/auth/change-password", {
				method: "POST",
				body: JSON.stringify(passwordChange),
			});
			setPasswordChange({ currentPassword: "", newPassword: "" });
			showNotice("Kata sandi berhasil diperbarui.");
		} catch (error) {
			setPageError(error instanceof Error ? error.message : "Kata sandi gagal diperbarui.");
		} finally {
			setSettingsBusy(false);
		}
	}

	function toggleNotifications() {
		const next = !notificationsEnabled;
		setNotificationsEnabled(next);
		window.localStorage.setItem("splendid-admin-notifications", String(next));
		setToast(next ? "Pemberitahuan tindakan diaktifkan." : "Pemberitahuan tindakan dinonaktifkan.");
	}

	function toggleDarkMode() {
		const next = !darkMode;
		setDarkMode(next);
		window.localStorage.setItem("splendid-admin-dark-mode", String(next));
		document.documentElement.classList.toggle("dark", next);
		setToast(next ? "Mode gelap diaktifkan." : "Mode terang diaktifkan.");
	}

	const workspaceTheme = darkMode ? "dark bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900";
	const panelTheme = darkMode ? "dark:bg-slate-900 dark:border-slate-800" : "bg-white border-slate-200";
	const textMuted = darkMode ? "dark:text-slate-400" : "text-slate-500";
	const currentTitle = title || collection?.label || "Panel Admin";
	const currentRoleLabel = currentAdmin?.role === "super_admin" ? "Super admin" : "Admin";
	const canDeleteRecords = collectionName !== "users" || currentAdmin?.role === "super_admin";

	return (
		<div className={`admin-workspace min-h-screen ${workspaceTheme}`}>
			<aside className={`fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r p-5 lg:flex ${panelTheme}`}>
				<Link href="/Dashboard" className="mb-8 flex items-center gap-3 rounded-xl px-2 py-1">
					<span className="grid size-11 place-items-center rounded-2xl bg-emerald-600 text-xl text-white">✿</span>
					<span><strong className="block text-sm">Pasar Splendid</strong><small className={`${textMuted} text-xs`}>Panel administrasi</small></span>
				</Link>
				<nav className="space-y-1">
					{navigation.map((item) => {
						const active = pathname === item.href || (item.href === "/PengelolaanBunga" && pathname === "/PasarBunga") || (item.href === "/PengelolaanPerlengkapan" && pathname === "/PasarPerlengkapan");
						return (
							<Link key={item.href} href={item.href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : `${textMuted} hover:bg-slate-100 dark:hover:bg-slate-800`}`}>
								<span className="grid size-6 place-items-center text-base">{item.icon}</span>{item.label}
							</Link>
						);
					})}
				</nav>
				<div className={`mt-auto rounded-2xl border p-4 ${panelTheme}`}>
					<div className="font-semibold">{profileName || currentAdmin?.name || "Admin"}</div>
					<div className={`mt-1 truncate text-xs ${textMuted}`}>{currentAdmin?.email ?? "Sesi admin aktif"}</div>
					<span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${currentAdmin?.role === "super_admin" ? "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>{currentRoleLabel}</span>
					<button data-auth-logout="true" className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:hover:bg-rose-950">Keluar</button>
				</div>
			</aside>

			<div className="min-w-0 lg:pl-64">
				<header className={`sticky top-0 z-10 flex min-h-16 items-center justify-between gap-4 border-b px-4 sm:px-7 ${panelTheme}`}>
					<div className="min-w-0">
						<div className={`text-xs ${textMuted}`}>Pasar Splendid / {currentRoleLabel}</div>
						<h1 className="truncate text-lg font-bold sm:text-xl">{currentTitle}</h1>
					</div>
					<div className="flex shrink-0 items-center gap-2">
						{route.mode === "list" && <Button onClick={() => setReloadKey((current) => current + 1)}>↻ <span className="hidden sm:inline">Muat ulang</span></Button>}
						{route.mode === "list" && collection && (isStallList
							? selectedStall
								? <Button variant="primary" onClick={openCreate}>＋ <span className="hidden sm:inline">Tambah data</span></Button>
								: null
							: <Button variant="primary" onClick={openCreate}>＋ <span className="hidden sm:inline">Tambah data</span></Button>
						)}
						<button data-auth-logout="true" className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 lg:hidden">Keluar</button>
					</div>
				</header>

				<nav className="flex gap-2 overflow-x-auto border-b border-slate-200 px-4 py-3 lg:hidden">
					{navigation.map((item) => <Link key={item.href} href={item.href} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${pathname === item.href ? "bg-emerald-100 text-emerald-800" : "bg-white text-slate-600"}`}>{item.label}</Link>)}
				</nav>

				<main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-7">
					{toast && <div role="status" className="fixed right-4 top-20 z-40 max-w-sm rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">{toast}</div>}
					{pageError && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>{pageError}</span><Button onClick={() => { setPageError(""); setReloadKey((current) => current + 1); }}>Coba lagi</Button></div>}

					{route.mode === "dashboard" && (
						<DashboardView counts={dashboardCounts} loading={isLoading} error={dashboardError} role={currentAdmin?.role ?? "admin"} />
					)}

					{route.mode === "list" && collectionName === "users" && (
						<AdminAccountsPanel
							admin={currentAdmin}
							accounts={adminAccounts}
							isBusy={settingsBusy}
							newAdmin={newAdmin}
							setNewAdmin={setNewAdmin}
							onRegisterAdmin={registerAdmin}
							onDeleteAdmin={deleteAdmin}
						/>
					)}

					{route.mode === "list" && collectionName === "promos" && (
						<div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${panelTheme}`}>
							<div><h2 className="font-bold">Diskon untuk semua produk</h2><p className={`mt-1 text-sm ${textMuted}`}>Promo aktif berlaku untuk produk bunga serta semua produk burung, ikan hias, hewan peliharaan, dan perlengkapan di semua stan. Jadwal mengikuti tanggal promo.</p></div>
							<span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${promoDiscountPercent > 0 ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{promoDiscountPercent > 0 ? `Diskon aktif ${promoDiscountPercent}%` : "Belum ada diskon aktif"}</span>
						</div>
					)}

					{isStallList && !stallId && (
						<section className="space-y-5">
							<div className={`flex flex-wrap items-end justify-between gap-4 rounded-2xl border p-5 sm:p-6 ${panelTheme}`}>
								<div>
									<p className={`text-sm font-semibold ${textMuted}`}>Kelola {collection?.label.toLocaleLowerCase("id-ID")} melalui stan</p>
									<h2 className="mt-1 text-xl font-bold">Daftar stan</h2>
									<p className={`mt-2 max-w-2xl text-sm ${textMuted}`}>Stan hanya dibuat saat Anda memilih Tambah stan. Penomoran dimulai dari Stan 1 dan berlanjut berurutan.</p>
								</div>
								<Button variant="primary" onClick={() => { setNewStallName(""); setIsAddingStall(true); }} disabled={isLoading || isCreatingStall}>＋ Tambah stan</Button>
							</div>
							{isLoading ? <div className={`rounded-2xl border p-10 text-center text-sm ${panelTheme} ${textMuted}`}>Memuat daftar stan…</div> : orderedStalls.length === 0 ? (
								<div className={`rounded-2xl border px-6 py-14 text-center ${panelTheme}`}>
									<div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-2xl text-emerald-700">№</div>
									<h2 className="mt-4 font-bold">Belum ada stan</h2>
									<p className={`mx-auto mt-1 max-w-md text-sm ${textMuted}`}>Tambahkan stan secara manual untuk mulai mengelola data {collection?.label.toLocaleLowerCase("id-ID")} di dalamnya.</p>
								</div>
							) : (
								<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
									{orderedStalls.map((stall) => {
										const count = records.filter((item) => belongsToStall(item, stall)).length;
										const number = stallNumber(stall);
										return <article key={stall.id} className={`rounded-2xl border p-5 ${panelTheme}`}>
											{recordImageSource(stall) && <Image src={recordImageSource(stall)!} alt={`Foto ${primaryText(stall)}`} width={640} height={360} unoptimized className="mb-4 h-36 w-full rounded-xl object-cover" />}
											<div className="flex items-start justify-between gap-3">
												<span className="grid size-12 place-items-center rounded-xl bg-emerald-50 text-lg font-bold text-emerald-800">{number}</span>
												<span className={`rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold ${textMuted}`}>{count} data</span>
											</div>
											<p className={`mt-4 text-xs ${textMuted}`}>Stan {number}</p>
											<h3 className="mt-1 text-lg font-bold">{typeof stall.name === "string" ? stall.name : `Stan ${number}`}</h3>
											<p className={`mt-1 text-sm ${textMuted}`}>Data {collection?.label.toLocaleLowerCase("id-ID")} di stan ini.</p>
											<div className="mt-5 flex flex-wrap gap-2">
												<Button variant="primary" onClick={() => setActiveStall(stall.id)}>Masuk ke stan →</Button>
												<Button variant="danger" disabled={count > 0 || isDeletingStall} onClick={() => setStallToDelete(stall)}>Hapus stan</Button>
											</div>
											{count > 0 && <p className="mt-2 text-xs text-slate-500">Kosongkan stan sebelum menghapusnya.</p>}
										</article>;
									})}
								</div>
							)}
						</section>
					)}

					{isStallList && stallId && !selectedStall && !isLoading && (
						<section className={`rounded-2xl border p-6 text-center ${panelTheme}`}>
							<h2 className="font-bold">Stan tidak ditemukan</h2>
							<p className={`mt-2 text-sm ${textMuted}`}>Pilih stan dari daftar yang tersedia untuk mengelola datanya.</p>
							<div className="mt-4"><Button onClick={() => setActiveStall("")}>Kembali ke daftar stan</Button></div>
						</section>
					)}

					{isStallList && selectedStall && (
						<div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${panelTheme}`}>
							<div className="flex items-center gap-3">
								<Button onClick={() => setActiveStall("")}>← Daftar stan</Button>
								<div><p className={`text-xs ${textMuted}`}>Stan {stallNumber(selectedStall)}</p><h2 className="font-bold">{typeof selectedStall.name === "string" ? selectedStall.name : `Stan ${stallNumber(selectedStall)}`}</h2></div>
							</div>
							<p className={`text-sm ${textMuted}`}>Tambah, ubah, atau hapus data dari dalam stan ini.</p>
						</div>
					)}

					{route.mode === "list" && collection && (!isStallList || Boolean(selectedStall)) && (
						<section className="space-y-5">
							<div className="flex flex-wrap items-end justify-between gap-3">
								<div>
									<p className={`text-sm ${textMuted}`}>{collectionName === "users" ? "Data profil pengguna aplikasi. Akun admin panel ditampilkan terpisah di atas." : currentAdmin?.role === "super_admin" ? `Kelola semua data ${collection.label.toLocaleLowerCase("id-ID")} dari satu tempat.` : `Daftar ini hanya menampilkan data ${collection.label.toLocaleLowerCase("id-ID")} yang dibuat oleh akun Anda.`}</p>
									<p className={`mt-1 text-xs ${textMuted}`}>{scopedRecords.length} data tersimpan{selectedStall ? ` di Stan ${stallNumber(selectedStall)}` : ""}</p>
								</div>
								<div className="flex flex-wrap gap-2">
									<Button onClick={exportCsv} disabled={filteredRecords.length === 0}>⇩ Ekspor CSV</Button>
										{canDeleteRecords && selectedIds.length > 0 && <Button variant="danger" onClick={() => setDeleteTarget({ id: "selected", name: `${selectedIds.length} data terpilih` })}>Hapus pilihan ({selectedIds.length})</Button>}
								</div>
							</div>

							<div className={`grid gap-3 rounded-2xl border p-4 sm:grid-cols-[minmax(0,1fr)_12rem_8rem] ${panelTheme}`}>
								<label className="flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 dark:border-slate-700">
									<span aria-hidden="true" className={textMuted}>⌕</span>
									<input aria-label={`Cari ${collection.label}`} className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-slate-400" placeholder={`Cari ${collection.label.toLocaleLowerCase("id-ID")}…`} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
								</label>
								<select aria-label="Filter status" className="rounded-xl border border-slate-200 bg-transparent px-3 py-3 text-sm dark:border-slate-700" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
									<option value="all">Semua status</option><option value="aktif">Aktif</option><option value="tidak aktif">Tidak aktif</option>
								</select>
								<select aria-label="Jumlah data per halaman" className="rounded-xl border border-slate-200 bg-transparent px-3 py-3 text-sm dark:border-slate-700" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>
									<option value={10}>10 per halaman</option><option value={25}>25 per halaman</option><option value={50}>50 per halaman</option>
								</select>
							</div>

							<div className={`overflow-hidden rounded-2xl border ${panelTheme}`}>
								<div className="hidden grid-cols-[2rem_minmax(0,1.4fr)_minmax(7rem,1fr)_minmax(7rem,.7fr)_minmax(6rem,.6fr)_10rem] items-center gap-3 border-b border-slate-200 px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500 md:grid dark:border-slate-800">
									{canDeleteRecords ? <input aria-label="Pilih semua data pada halaman" type="checkbox" checked={allVisibleSelected} onChange={toggleSelectVisible} /> : <span aria-hidden="true" />}
													<span>Nama</span><span>{collectionName === "promos" ? "Masa berlaku" : "Kategori"}</span><span>{collectionName === "promos" ? "Diskon" : "Harga"}</span><span>Status</span><span className="text-right">Aksi</span>
								</div>
								{isLoading ? <div className={`p-10 text-center text-sm ${textMuted}`}>Memuat data…</div> : pageRecords.length === 0 ? (
									<div className="px-6 py-14 text-center">
										<div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-2xl text-emerald-700">{collection.singular.slice(0, 1)}</div>
										<h2 className="mt-4 font-bold">{scopedRecords.length === 0 ? "Belum ada data" : "Data tidak ditemukan"}</h2>
										<p className={`mx-auto mt-1 max-w-md text-sm ${textMuted}`}>{scopedRecords.length === 0 ? `Tambahkan ${collection.singular.toLocaleLowerCase("id-ID")} pertama agar data muncul di sini.` : "Coba ubah kata pencarian atau filter status."}</p>
										{scopedRecords.length === 0 && <div className="mt-5"><Button variant="primary" onClick={openCreate}>＋ Tambah data pertama</Button></div>}
									</div>
								) : (
									<div className="divide-y divide-slate-100 dark:divide-slate-800">
										{pageRecords.map((item) => {
											const itemStatus = collectionName === "promos" ? promoStatusLabel(item, localToday) : displayValue(item.status);
											const active = collectionName === "promos" ? itemStatus === "Aktif" && Number(item.discountPercent) > 0 : String(item.status ?? "").toLocaleLowerCase("id-ID") === "aktif";
											return (
												<div key={item.id} className="grid gap-3 px-4 py-4 md:grid-cols-[2rem_minmax(0,1.4fr)_minmax(7rem,1fr)_minmax(7rem,.7fr)_minmax(6rem,.6fr)_10rem] md:items-center md:px-5">
												{canDeleteRecords ? <input aria-label={`Pilih ${primaryText(item)}`} type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelect(item.id)} /> : <span aria-hidden="true" />}
													<button onClick={() => setDetailRecord(item)} className="flex min-w-0 items-center gap-3 text-left">
										{recordImageSource(item) && <Image src={recordImageSource(item)!} alt="" width={48} height={48} unoptimized className="size-12 shrink-0 rounded-lg border border-slate-200 object-cover" />}
														<span className="min-w-0">
															<strong className="block truncate text-sm">{primaryText(item)}</strong>
															<span className={`mt-1 block truncate text-xs ${textMuted}`}>{typeof item.description === "string" ? item.description : typeof item.email === "string" ? item.email : `Diperbarui ${formatDate(item.updatedAt)}`}</span>
														</span>
													</button>
													<span className="text-sm text-slate-600 dark:text-slate-300"><span className="mr-2 text-xs text-slate-400 md:hidden">{collectionName === "promos" ? "Masa berlaku" : "Kategori"}</span>{collectionName === "promos" ? `${String(item.startDate ?? "—")} – ${String(item.endDate ?? "—")}` : displayValue(item.category ?? item.sector ?? item.role)}</span>
													<span className="text-sm font-semibold text-slate-700 dark:text-slate-200"><span className="mr-2 text-xs text-slate-400 md:hidden">{collectionName === "promos" ? "Diskon" : "Harga / diskon / stok"}</span>{item.price !== undefined ? discountableCollections.has(collectionName) && promoDiscountPercent > 0 ? <span className="block"><span className="block text-xs font-normal text-slate-500 line-through">{formatCurrency(item.price)}</span><span className="text-emerald-700 dark:text-emerald-300">{formatCurrency(Number(item.price) * (100 - promoDiscountPercent) / 100)}</span><span className="ml-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">−{promoDiscountPercent}%</span></span> : formatCurrency(item.price) : item.discountPercent !== undefined ? `${formatQuantity(item.discountPercent)}%` : item.stock !== undefined ? formatQuantity(item.stock) : "—"}</span>
													<span><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : item.status ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" : "text-slate-400"}`}>{itemStatus}</span></span>
													<div className="flex flex-wrap gap-2 md:justify-end">
														{collectionName === "market_locations" && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([item.latitude, item.longitude].filter(Boolean).join(",") || [primaryText(item), item.sector].filter(Boolean).join(" "))}`} target="_blank" rel="noreferrer" className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950">Lihat peta</a>}
														<Link href={editUrl(item.id)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Ubah</Link>
													{canDeleteRecords && <button onClick={() => requestDelete(item)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950">Hapus</button>}
													</div>
												</div>
										);
										})}
									</div>
								)}
							</div>

							<div className="flex flex-wrap items-center justify-between gap-3 text-sm">
								<span className={textMuted}>Menampilkan {filteredRecords.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredRecords.length)} dari {filteredRecords.length} data</span>
								<div className="flex gap-2"><Button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>Sebelumnya</Button><Button onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={page >= pageCount}>Berikutnya</Button></div>
							</div>
						</section>
					)}

					{(route.mode === "create" || route.mode === "edit") && collection && (
						<section className={`mx-auto max-w-3xl rounded-2xl border p-5 sm:p-7 ${panelTheme}`}>
							<div className="mb-6">
								<p className={`text-sm ${textMuted}`}>{route.mode === "create" ? `Isi informasi ${collection.singular.toLocaleLowerCase("id-ID")} baru.` : "Perbarui informasi lalu simpan perubahan."}</p>
								{collectionName === "promos" && <p className="mt-1 text-xs text-emerald-700">Promo mencakup semua produk. Isi masa berlaku, besaran diskon, deskripsi, dan syarat promo.</p>}
								{route.mode === "edit" && <p className={`mt-1 text-xs ${textMuted}`}>ID data: {recordId || "belum dipilih"}</p>}
							</div>
							{isStallCollection && (!routeContextReady || !selectedStall) ? (
								<div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
									{!routeContextReady || loadedStallsKey !== stallLoadKey ? "Memuat daftar stan…" : `Pilih stan terlebih dahulu untuk mengelola data ${collection.singular.toLocaleLowerCase("id-ID")}.`}
									{routeContextReady && loadedStallsKey === stallLoadKey && <div className="mt-4"><Button onClick={() => router.push(listPaths[collectionName] ?? "/Dashboard")}>Pilih stan</Button></div>}
								</div>
							) : route.mode === "edit" && isLoading ? <p className={`py-8 text-center ${textMuted}`}>Memuat data…</p> : route.mode === "edit" && !record ? (
								<div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Data tidak ditemukan. Buka halaman ini dari tombol Ubah pada daftar data.</div>
							) : (
								<form onSubmit={handleRecordSubmit} className="space-y-5">
									<div className="grid gap-4 sm:grid-cols-2">
										{collection.fields.map((field) => <FieldInput key={field.key} field={field} value={formValues[field.key] ?? (field.key === "status" && route.mode === "create" ? "Aktif" : "")} onChange={(value) => setFormValues((current) => ({ ...current, [field.key]: value }))} />)}
									</div>
									<details className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
										<summary className="cursor-pointer text-sm font-semibold">Data tambahan (opsional)</summary>
										<p className={`mt-2 text-xs ${textMuted}`}>Gunakan JSON untuk menyimpan kolom khusus. Contoh: {`{"warna":"merah"}`}</p>
										<textarea value={extraJson} onChange={(event) => setExtraJson(event.target.value)} className="mt-3 min-h-28 w-full rounded-xl border border-slate-200 bg-transparent p-3 font-mono text-xs outline-none focus:border-emerald-500 dark:border-slate-700" spellCheck={false} />
									</details>
									{formError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{formError}</p>}
									<div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
										<Button onClick={() => router.push(listPathWithStall(collectionName, selectedStall?.id ?? ""))}>Batal</Button>
										<Button type="submit" variant="primary" disabled={isSaving || isUploadingImage || (route.mode === "edit" && !record)}>{isUploadingImage ? "Mengunggah gambar…" : isSaving ? "Menyimpan…" : route.mode === "create" ? "Simpan data" : "Simpan perubahan"}</Button>
									</div>
								</form>
							)}
						</section>
					)}

					{route.mode === "delete" && collection && (
						<section className={`mx-auto max-w-xl rounded-2xl border p-6 sm:p-8 ${panelTheme}`}>
							<div className="mx-auto grid size-14 place-items-center rounded-full bg-rose-50 text-2xl text-rose-600">!</div>
							<h2 className="mt-4 text-center text-xl font-bold">Hapus {collection.singular.toLocaleLowerCase("id-ID")}?</h2>
							{!canDeleteRecords ? <p className="mt-2 text-center text-sm text-amber-700">Hanya super admin yang dapat menghapus profil pengguna.</p> : isLoading ? <p className={`mt-2 text-center text-sm ${textMuted}`}>Memuat data…</p> : record ? <p className={`mt-2 text-center text-sm ${textMuted}`}>Data <strong className="text-slate-900 dark:text-white">{primaryText(record)}</strong> akan dihapus permanen.</p> : <p className="mt-2 text-center text-sm text-amber-700">Data tidak ditemukan. Pilih data dari daftar untuk menghapusnya.</p>}
							<div className="mt-6 flex flex-wrap justify-center gap-2"><Button onClick={() => router.push(listPathWithStall(collectionName, selectedStall?.id ?? ""))}>Batal</Button>{canDeleteRecords && <Button variant="danger" disabled={!record || isDeleting} onClick={() => record && void performDelete(record)}>{isDeleting ? "Menghapus…" : "Ya, hapus data"}</Button>}</div>
						</section>
					)}

					{route.mode === "settings" && (
						<SettingsView
							admin={currentAdmin}
							profileName={profileName}
							setProfileName={setProfileName}
							isBusy={settingsBusy}
							notificationsEnabled={notificationsEnabled}
							darkMode={darkMode}
							onSaveProfile={saveProfile}
							onToggleNotifications={toggleNotifications}
							onToggleDarkMode={toggleDarkMode}
							passwordChange={passwordChange}
							setPasswordChange={setPasswordChange}
							onChangePassword={changePassword}
						/>
					)}
				</main>
			</div>

			{isAddingStall && isStallList && !stallId && <Modal title="Tambah stan baru" onClose={() => { if (!isCreatingStall) { setIsAddingStall(false); setNewStallPhoto(""); } }}><form onSubmit={(event) => void addStall(event)} className="space-y-4"><label className="block space-y-1.5 text-sm font-medium">Nama stan<input autoFocus required maxLength={120} value={newStallName} onChange={(event) => setNewStallName(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100" placeholder="Contoh: Kios Melati" /></label><FieldInput field={{ key: "photoUrl", label: "Foto stan", type: "image" }} value={newStallPhoto} onChange={setNewStallPhoto} /><p className="text-sm text-slate-500">Nomor stan berikutnya: <strong>Stan {nextStallNumber}</strong></p><div className="flex justify-end gap-2"><Button disabled={isCreatingStall || isUploadingStallPhoto} onClick={() => { setIsAddingStall(false); setNewStallPhoto(""); }}>Batal</Button><Button type="submit" variant="primary" disabled={isCreatingStall || !newStallName.trim()}>{isUploadingStallPhoto ? "Mengunggah foto…" : isCreatingStall ? "Menyimpan…" : "Simpan stan"}</Button></div></form></Modal>}
			{stallToDelete && <Modal title="Hapus stan?" onClose={() => { if (!isDeletingStall) setStallToDelete(null); }}><p className="text-sm text-slate-600 dark:text-slate-300">Stan <strong>{typeof stallToDelete.name === "string" ? stallToDelete.name : `Stan ${stallNumber(stallToDelete)}`}</strong> akan dihapus. Stan hanya bisa dihapus jika tidak memiliki barang.</p><div className="mt-6 flex justify-end gap-2"><Button disabled={isDeletingStall} onClick={() => setStallToDelete(null)}>Batal</Button><Button variant="danger" disabled={isDeletingStall} onClick={() => void deleteStall(stallToDelete)}>{isDeletingStall ? "Menghapus…" : "Ya, hapus stan"}</Button></div></Modal>}
			{detailRecord && <Modal title={primaryText(detailRecord)} onClose={() => setDetailRecord(null)}><div className="divide-y divide-slate-100 dark:divide-slate-800">{Object.entries(detailRecord).map(([key, value]) => <div key={key} className="grid grid-cols-[minmax(7rem,.7fr)_minmax(0,1fr)] gap-4 py-2 text-sm"><span className="font-medium capitalize text-slate-500">{key.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)}</span>{isImageFieldKey(key) && imageSource(value) ? <Image src={imageSource(value)!} alt={`Gambar ${primaryText(detailRecord)}`} width={640} height={480} unoptimized className="h-auto max-h-72 max-w-full rounded-xl object-contain" /> : key === "price" && discountableCollections.has(collectionName) && promoDiscountPercent > 0 ? <span><span className="line-through text-slate-500">{formatCurrency(value)}</span><br /><strong className="text-emerald-700">{formatCurrency(Number(value) * (100 - promoDiscountPercent) / 100)}</strong><br /><span className="text-xs text-emerald-700">Diskon {promoDiscountPercent}%</span></span> : <span className="break-words">{key === "price" ? formatCurrency(value) : key === "stock" ? formatQuantity(value) : displayValue(value)}</span>}</div>)}</div></Modal>}
			{deleteTarget && canDeleteRecords && <Modal title="Konfirmasi penghapusan" onClose={() => setDeleteTarget(null)}><p className="text-sm text-slate-600 dark:text-slate-300">{deleteTarget.id === "selected" ? `Hapus ${selectedIds.length} data yang dipilih? Tindakan ini tidak dapat dibatalkan.` : <>Hapus <strong>{primaryText(deleteTarget)}</strong>? Tindakan ini tidak dapat dibatalkan.</>}</p><div className="mt-6 flex justify-end gap-2"><Button onClick={() => setDeleteTarget(null)}>Batal</Button><Button variant="danger" disabled={isDeleting} onClick={() => deleteTarget.id === "selected" ? void deleteSelected() : void performDelete(deleteTarget)}>{isDeleting ? "Menghapus…" : "Hapus"}</Button></div></Modal>}
		</div>
	);
}

function DashboardView({ counts, loading, error, role }: { counts: Record<string, number>; loading: boolean; error: string; role: "super_admin" | "admin" }) {
	const cards = [
		{ key: "flowers", label: "Bunga", href: "/PengelolaanBunga", icon: "✿" },
		{ key: "birds", label: "Burung", href: "/PengelolaanKategoriBurung", icon: "♧" },
		{ key: "fish", label: "Ikan hias", href: "/PengelolaanIkanHias", icon: "≈" },
		{ key: "pets", label: "Hewan peliharaan", href: "/HewanPeliharaan", icon: "♡" },
		{ key: "supplies", label: "Perlengkapan", href: "/PengelolaanPerlengkapan", icon: "▤" },
		{ key: "promos", label: "Promo", href: "/Promo", icon: "%" },
	];
	const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
	return (
		<section className="space-y-6">
			<div className="relative isolate overflow-hidden rounded-3xl bg-emerald-950 p-6 text-white shadow-sm sm:p-8">
				<Image src="/images/pasar-splendid-market.jpg" alt="" fill priority sizes="(max-width: 1280px) 100vw, 1152px" className="z-0 object-cover object-[center_55%]" />
				<div aria-hidden="true" className="absolute inset-0 z-0 bg-gradient-to-r from-emerald-950/95 via-emerald-950/80 to-emerald-950/30" />
				<div className="relative z-10">
				<p className="text-sm font-semibold text-emerald-50">Ringkasan Pasar Splendid</p>
				<h2 className="mt-2 text-2xl font-bold sm:text-3xl">Selamat datang di panel {role === "super_admin" ? "super admin" : "admin"}</h2>
				<p className="mt-2 max-w-2xl text-sm text-emerald-50">{role === "super_admin" ? "Pantau dan kelola seluruh katalog, stan, pengguna, forum, dan lokasi pasar." : "Pantau katalog dan stan, pengguna, forum, serta lokasi pasar yang dibuat oleh akun Anda."}</p>
				<div className="mt-6 flex flex-wrap gap-3"><div className="rounded-2xl bg-white/15 px-4 py-3"><span className="block text-2xl font-bold">{loading ? "…" : total}</span><span className="text-xs text-emerald-50">total data</span></div></div>
				</div>
			</div>
			{error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
				{cards.map((card) => <Link href={card.href} key={card.key} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"><div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-xl text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{card.icon}</span><span className="text-sm font-semibold text-emerald-700">Lihat data →</span></div><p className="mt-5 text-3xl font-bold">{loading ? "…" : counts[card.key] ?? 0}</p><p className="mt-1 text-sm text-slate-500">{card.label}</p></Link>)}
			</div>
			<div className="grid gap-4 lg:grid-cols-2">
				<QuickLink href="/User" title="Kelola pengguna" text={`${loading ? "Memuat" : counts.users ?? 0} profil pengguna terdaftar`} />
				<QuickLink href="/ForumKomunitas" title="Forum komunitas" text={`${loading ? "Memuat" : counts.community_posts ?? 0} kiriman komunitas`} />
				<QuickLink href="/PetaLokasiPasar" title="Lokasi pasar" text={`${loading ? "Memuat" : counts.market_locations ?? 0} titik lokasi tercatat`} />
				<QuickLink href="/Pengaturan" title="Pengaturan akun" text="Atur profil, keamanan, dan preferensi panel" />
			</div>
		</section>
	);
}

function QuickLink({ href, title, text }: { href: string; title: string; text: string }) {
	return <Link href={href} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-emerald-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"><strong className="block">{title}</strong><span className="mt-1 block text-sm text-slate-500">{text}</span></Link>;
}

function AdminAccountsPanel({
	admin,
	accounts,
	isBusy,
	newAdmin,
	setNewAdmin,
	onRegisterAdmin,
	onDeleteAdmin,
}: {
	admin: AdminIdentity | null;
	accounts: AdminAccount[];
	isBusy: boolean;
	newAdmin: { name: string; email: string; password: string };
	setNewAdmin: (value: { name: string; email: string; password: string }) => void;
	onRegisterAdmin: (event: FormEvent<HTMLFormElement>) => void;
	onDeleteAdmin: (account: AdminAccount) => void;
}) {
	const control = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-950";
	const isSuperAdmin = admin?.role === "super_admin";
	return (
		<section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h2 className="text-lg font-bold">Akun admin terdaftar</h2>
					<p className="mt-1 text-sm text-slate-500">{isSuperAdmin ? "Super admin dapat membuat dan menghapus akun admin biasa. Admin biasa hanya dapat melihat daftar ini." : "Daftar akun admin panel. Akun admin biasa tidak dapat membuat atau menghapus akun."}</p>
				</div>
				<span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">{accounts.length} akun</span>
			</div>
			<div className="mt-5 overflow-x-auto">
				<table className="w-full min-w-[34rem] text-left text-sm">
					<thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-700"><tr><th className="py-3 pr-4">Nama</th><th className="py-3 pr-4">Email login</th><th className="py-3 pr-4">Peran</th>{isSuperAdmin && <th className="py-3 text-right">Aksi</th>}</tr></thead>
					<tbody className="divide-y divide-slate-100 dark:divide-slate-800">
						{accounts.map((account) => (
							<tr key={account.id}>
								<td className="py-3 pr-4 font-medium">{account.name}</td>
								<td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{account.email}</td>
								<td className="py-3 pr-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${account.role === "super_admin" ? "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>{account.role === "super_admin" ? "Super admin" : "Admin"}</span></td>
								{isSuperAdmin && <td className="py-3 text-right">{account.role === "admin" && account.email !== admin?.email ? <Button variant="danger" disabled={isBusy} onClick={() => onDeleteAdmin(account)}>Hapus</Button> : <span className="text-xs text-slate-400">Tetap aktif</span>}</td>}
							</tr>
						))}
						{accounts.length === 0 && <tr><td colSpan={isSuperAdmin ? 4 : 3} className="py-6 text-center text-slate-500">Belum ada akun admin.</td></tr>}
					</tbody>
				</table>
			</div>
			{isSuperAdmin && <div className="mt-7 border-t border-slate-100 pt-6 dark:border-slate-800">
				<h3 className="font-semibold">Buat akun admin baru</h3>
				<p className="mt-1 text-sm text-slate-500">Akun yang dibuat akan memiliki peran admin biasa. Kata sandi minimal 12 karakter.</p>
				<form onSubmit={onRegisterAdmin} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate>
					<label className="block space-y-1.5 text-sm font-medium">Nama<input className={control} required minLength={2} maxLength={120} value={newAdmin.name} onChange={(event) => setNewAdmin({ ...newAdmin, name: event.target.value })} /></label>
					<label className="block space-y-1.5 text-sm font-medium">Email<input type="email" className={control} required maxLength={254} value={newAdmin.email} onChange={(event) => setNewAdmin({ ...newAdmin, email: event.target.value })} /></label>
					<label className="block space-y-1.5 text-sm font-medium sm:col-span-2">Kata sandi sementara<input type="password" autoComplete="new-password" className={control} required minLength={12} maxLength={128} value={newAdmin.password} onChange={(event) => setNewAdmin({ ...newAdmin, password: event.target.value })} /></label>
					<div className="sm:col-span-2"><Button type="submit" variant="primary" disabled={isBusy}>Buat akun admin</Button></div>
				</form>
			</div>}
		</section>
	);
}

function SettingsView({
	admin,
	profileName,
	setProfileName,
	isBusy,
	notificationsEnabled,
	darkMode,
	onSaveProfile,
	onToggleNotifications,
	onToggleDarkMode,
	passwordChange,
	setPasswordChange,
	onChangePassword,
}: {
	admin: AdminIdentity | null;
	profileName: string;
	setProfileName: (value: string) => void;
	isBusy: boolean;
	notificationsEnabled: boolean;
	darkMode: boolean;
	onSaveProfile: (event: FormEvent<HTMLFormElement>) => void;
	onToggleNotifications: () => void;
	onToggleDarkMode: () => void;
	passwordChange: { currentPassword: string; newPassword: string };
	setPasswordChange: (value: { currentPassword: string; newPassword: string }) => void;
	onChangePassword: (event: FormEvent<HTMLFormElement>) => void;
}) {
	const control = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-950";
	return (
		<section className="max-w-4xl space-y-5">
			<div className="grid items-start gap-5 xl:grid-cols-2">
				<div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
					<h2 className="text-lg font-bold">Profil admin</h2><p className="mt-1 text-sm text-slate-500">Nama profil tersimpan untuk panel admin ini.</p>
					<form onSubmit={onSaveProfile} className="mt-5 space-y-4">
						<label className="block space-y-1.5 text-sm font-medium">Nama tampilan<input className={control} required value={profileName} onChange={(event) => setProfileName(event.target.value)} /></label>
						<label className="block space-y-1.5 text-sm font-medium">Email akun<input className={`${control} bg-slate-50 dark:bg-slate-900`} readOnly value={admin?.email ?? ""} /></label>
						<div className="flex justify-end"><Button type="submit" variant="primary" disabled={isBusy || !admin}>Simpan profil</Button></div>
					</form>
				</div>
				<div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
					<h2 className="text-lg font-bold">Keamanan akun</h2><p className="mt-1 text-sm text-slate-500">Kata sandi baru harus terdiri dari 12–128 karakter.</p>
					<form onSubmit={onChangePassword} className="mt-5 grid gap-4 sm:grid-cols-2">
						<label className="block space-y-1.5 text-sm font-medium">Kata sandi saat ini<input type="password" autoComplete="current-password" className={control} required value={passwordChange.currentPassword} onChange={(event) => setPasswordChange({ ...passwordChange, currentPassword: event.target.value })} /></label>
						<label className="block space-y-1.5 text-sm font-medium">Kata sandi baru<input type="password" autoComplete="new-password" minLength={12} maxLength={128} className={control} required value={passwordChange.newPassword} onChange={(event) => setPasswordChange({ ...passwordChange, newPassword: event.target.value })} /></label>
						<div className="sm:col-span-2 flex justify-end"><Button type="submit" variant="primary" disabled={isBusy}>Perbarui kata sandi</Button></div>
					</form>
				</div>
				<div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
					<h2 className="text-lg font-bold">Preferensi</h2>
					<PreferenceRow title="Pemberitahuan tindakan" text="Tampilkan pesan setelah data berhasil disimpan atau dihapus." enabled={notificationsEnabled} onToggle={onToggleNotifications} />
					<PreferenceRow title="Mode gelap" text="Simpan tampilan pilihan di perangkat ini." enabled={darkMode} onToggle={onToggleDarkMode} />
				</div>
			</div>
		</section>
	);
}

function PreferenceRow({ title, text, enabled, onToggle }: { title: string; text: string; enabled: boolean; onToggle: () => void }) {
	return <div className="mt-4 flex items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800"><div><strong className="text-sm">{title}</strong><p className="mt-1 text-xs text-slate-500">{text}</p></div><button type="button" role="switch" aria-checked={enabled} aria-label={title} onClick={onToggle} className={`relative h-7 w-12 shrink-0 rounded-full transition ${enabled ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"}`}><span className={`absolute top-1 size-5 rounded-full bg-white transition ${enabled ? "left-6" : "left-1"}`} /></button></div>;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
	return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-label={title} className="max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100 sm:p-7"><div className="mb-5 flex items-start justify-between gap-4"><h2 className="text-lg font-bold">{title}</h2><button type="button" aria-label="Tutup" onClick={onClose} className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">×</button></div>{children}</section></div>;
}
