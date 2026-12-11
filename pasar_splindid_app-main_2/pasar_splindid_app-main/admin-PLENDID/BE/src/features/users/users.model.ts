import { CollectionModel } from "../../models/collection.model";

export class UserModel extends CollectionModel {
	constructor() {
		super("users");
	}
}

export const usersModel = new UserModel();

