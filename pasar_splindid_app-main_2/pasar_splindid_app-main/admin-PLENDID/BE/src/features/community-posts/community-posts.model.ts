import { CollectionModel } from "../../models/collection.model";

export class CommunityPostsModel extends CollectionModel {
	constructor() {
		super("community_posts");
	}
}

export const communityPostsModel = new CommunityPostsModel();

