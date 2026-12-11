import { createCollectionController } from "../shared/collection.controller";
import { birdsModel } from "./birds.model";

export const birdsController = createCollectionController(birdsModel);

