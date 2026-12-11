import { createCollectionRouter } from "../shared/collection.routes";
import { birdsController } from "./birds.controller";
import { birdsModel } from "./birds.model";

export const birdsRoutes = createCollectionRouter(birdsModel, birdsController);

