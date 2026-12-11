import { createCollectionController } from "../shared/collection.controller";
import { flowersModel } from "./flowers.model";

export const flowersController = createCollectionController(flowersModel);

