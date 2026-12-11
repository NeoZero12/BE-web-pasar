import { createCollectionRouter } from "../shared/collection.routes";
import { communityPostsController } from "./community-posts.controller";
import { communityPostsModel } from "./community-posts.model";

export const communityPostsRoutes = createCollectionRouter(communityPostsModel, communityPostsController);

