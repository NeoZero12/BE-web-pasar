import { CollectionModel } from "../../models/collection.model";

export class SuppliesModel extends CollectionModel {
	constructor() {
		super("supplies");
	}
}

export const suppliesModel = new SuppliesModel();

