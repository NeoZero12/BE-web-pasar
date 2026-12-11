import { CollectionModel } from "../../models/collection.model";

export class PetModel extends CollectionModel {
	constructor() {
		super("pets");
	}
}

export const petsModel = new PetModel();

