import { CollectionModel } from "../../models/collection.model";

export class AdminProfilesModel extends CollectionModel {
	constructor() {
		super("admin_profiles");
	}
}

export const adminProfilesModel = new AdminProfilesModel();

