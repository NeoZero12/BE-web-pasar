// Keep browser requests on the Next.js origin; app/api forwards them to the backend.
export const API_BASE_URL = "/api";
export const AUTH_TOKEN_KEY = "splendid-admin-token";

export async function validateSession(token?: string): Promise<boolean> {
	try {
		const headers = new Headers();
		if (token) headers.set("Authorization", `Bearer ${token}`);
		const response = await fetch(`${API_BASE_URL}/auth/me`, {
			cache: "no-store",
			credentials: "same-origin",
			headers,
		});
		return response.ok;
	} catch {
		return false;
	}
}

export async function endSession(token?: string | null): Promise<void> {
	try {
		const headers = new Headers();
		if (token) headers.set("Authorization", `Bearer ${token}`);
		await fetch(`${API_BASE_URL}/auth/logout`, {
			method: "POST",
			credentials: "same-origin",
			headers,
		});
	} catch {
		// The client still clears any legacy browser token if the API is offline.
	}
}
