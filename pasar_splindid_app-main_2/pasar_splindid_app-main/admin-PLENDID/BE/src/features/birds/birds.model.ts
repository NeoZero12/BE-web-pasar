import { CollectionModel } from "../../models/collection.model";

export class BirdModel extends CollectionModel {
	constructor() {
		super("birds");
	}
}

export const birdsModel = new BirdModel();

