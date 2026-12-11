import { createCollectionRouter } from "../shared/collection.routes";
import { marketLocationsController } from "./market-locations.controller";
import { marketLocationsModel } from "./market-locations.model";

export const marketLocationsRoutes = createCollectionRouter(marketLocationsModel, marketLocationsController);

