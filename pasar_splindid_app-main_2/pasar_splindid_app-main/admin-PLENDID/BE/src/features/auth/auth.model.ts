import {
	authenticateAdmin,
	createAdminToken,
	hashPassword,
	revokeAdminSession,
	revokeAdminSessionsForEmail,
} from "../../auth";
import { dataStore } from "../../data-store";

export const authModel = {
	authenticate: authenticateAdmin,
	createToken: createAdminToken,
	hashPassword,
	revokeSession: revokeAdminSession,
	revokeSessionsForEmail: revokeAdminSessionsForEmail,
	findAdminById: dataStore.findAdminById.bind(dataStore),
	listAdminAccounts: dataStore.listAdminAccounts.bind(dataStore),
	createAdminAccount: dataStore.createAdminAccount.bind(dataStore),
	deleteAdminById: dataStore.deleteAdminById.bind(dataStore),
	setAdminPassword: dataStore.setAdminPassword.bind(dataStore),
};
