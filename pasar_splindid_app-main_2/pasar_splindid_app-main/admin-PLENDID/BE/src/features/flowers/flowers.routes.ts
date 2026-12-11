import { createCollectionRouter } from "../shared/collection.routes";
import { flowersController } from "./flowers.controller";
import { flowersModel } from "./flowers.model";

export const flowersRoutes = createCollectionRouter(flowersModel, flowersController);

