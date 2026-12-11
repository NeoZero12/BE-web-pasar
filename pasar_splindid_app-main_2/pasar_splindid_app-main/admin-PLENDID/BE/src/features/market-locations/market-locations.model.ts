import { CollectionModel } from "../../models/collection.model";

export class MarketLocationsModel extends CollectionModel {
	constructor() {
		super("market_locations");
	}
}

export const marketLocationsModel = new MarketLocationsModel();

