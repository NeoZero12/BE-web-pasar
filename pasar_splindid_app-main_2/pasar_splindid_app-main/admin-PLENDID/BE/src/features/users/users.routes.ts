import { createCollectionRouter } from "../shared/collection.routes";
import { requireSuperAdminForUserProfiles } from "../../middleware/auth.middleware";
import { usersController } from "./users.controller";
import { usersModel } from "./users.model";

export const usersRoutes = createCollectionRouter(usersModel, usersController, {
	deleteMiddleware: requireSuperAdminForUserProfiles,
});

