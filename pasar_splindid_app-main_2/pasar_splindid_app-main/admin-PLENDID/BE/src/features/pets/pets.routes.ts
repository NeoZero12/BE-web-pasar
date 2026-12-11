import { createCollectionRouter } from "../shared/collection.routes";
import { petsController } from "./pets.controller";
import { petsModel } from "./pets.model";

export const petsRoutes = createCollectionRouter(petsModel, petsController);

