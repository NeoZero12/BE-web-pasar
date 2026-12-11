import { createCollectionRouter } from "../shared/collection.routes";
import { adminProfilesController } from "./admin-profiles.controller";
import { adminProfilesModel } from "./admin-profiles.model";

export const adminProfilesRoutes = createCollectionRouter(adminProfilesModel, adminProfilesController);

