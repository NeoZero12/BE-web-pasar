import { createCollectionController } from "../shared/collection.controller";
import { petsModel } from "./pets.model";

export const petsController = createCollectionController(petsModel);

