import { createCollectionController } from "../shared/collection.controller";
import { fishModel } from "./fish.model";

export const fishController = createCollectionController(fishModel);

