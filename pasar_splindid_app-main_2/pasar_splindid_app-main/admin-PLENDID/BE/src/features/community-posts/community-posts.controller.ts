import { createCollectionController } from "../shared/collection.controller";
import { communityPostsModel } from "./community-posts.model";

export const communityPostsController = createCollectionController(communityPostsModel);

