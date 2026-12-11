import { createCollectionController } from "../shared/collection.controller";
import { adminProfilesModel } from "./admin-profiles.model";

export const adminProfilesController = createCollectionController(adminProfilesModel);

