import { createCollectionController } from "../shared/collection.controller";
import { usersModel } from "./users.model";

export const usersController = createCollectionController(usersModel);

