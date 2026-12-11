import { createCollectionRouter } from "../shared/collection.routes";
import { suppliesController } from "./supplies.controller";
import { suppliesModel } from "./supplies.model";

export const suppliesRoutes = createCollectionRouter(suppliesModel, suppliesController);

