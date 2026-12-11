import { CollectionModel } from "../../models/collection.model";

export class FishModel extends CollectionModel {
	constructor() {
		super("fish");
	}
}

export const fishModel = new FishModel();

