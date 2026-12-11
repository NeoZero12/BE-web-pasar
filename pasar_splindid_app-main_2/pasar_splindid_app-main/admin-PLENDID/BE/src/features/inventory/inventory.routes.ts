import { createCollectionRouter } from "../shared/collection.routes";
import { inventoryController } from "./inventory.controller";
import { inventoryModel } from "./inventory.model";

export const inventoryRoutes = createCollectionRouter(inventoryModel, inventoryController);

