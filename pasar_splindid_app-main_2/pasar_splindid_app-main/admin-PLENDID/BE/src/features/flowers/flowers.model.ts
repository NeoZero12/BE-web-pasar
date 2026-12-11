import { CollectionModel } from "../../models/collection.model";

export class FlowerModel extends CollectionModel {
	constructor() {
		super("flowers");
	}
}

export const flowersModel = new FlowerModel();

