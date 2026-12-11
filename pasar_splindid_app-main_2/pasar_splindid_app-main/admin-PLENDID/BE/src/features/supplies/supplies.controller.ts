import { createCollectionController } from "../shared/collection.controller";
import { suppliesModel } from "./supplies.model";

export const suppliesController = createCollectionController(suppliesModel);

