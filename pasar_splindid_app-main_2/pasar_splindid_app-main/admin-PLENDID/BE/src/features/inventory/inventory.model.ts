import { CollectionModel } from "../../models/collection.model";

export class InventoryModel extends CollectionModel {
	constructor() {
		super("inventory");
	}
}

export const inventoryModel = new InventoryModel();

