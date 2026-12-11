import { createCollectionRouter } from "../shared/collection.routes";
import { fishController } from "./fish.controller";
import { fishModel } from "./fish.model";

export const fishRoutes = createCollectionRouter(fishModel, fishController);

