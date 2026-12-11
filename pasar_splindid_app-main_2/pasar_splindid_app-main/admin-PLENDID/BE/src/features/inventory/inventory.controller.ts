import { createCollectionController } from "../shared/collection.controller";
import { inventoryModel } from "./inventory.model";

export const inventoryController = createCollectionController(inventoryModel);

