import { createCollectionController } from "../shared/collection.controller";
import { marketLocationsModel } from "./market-locations.model";

export const marketLocationsController = createCollectionController(marketLocationsModel);

