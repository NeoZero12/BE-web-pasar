import { dataStore, validateRecordInput, type DataRecord, type ListPage } from "../data-store";
import type { AdminIdentity } from "../auth";
import type { ListOptions } from "../validation/list-query";

export class CollectionModel {
	constructor(readonly collection: string) {}

	list(actor: AdminIdentity): Promise<DataRecord[]> {
		return dataStore.list(this.collection, actor);
	}

	listPage(actor: AdminIdentity, options: ListOptions): Promise<ListPage<DataRecord>> {
		return dataStore.listPage(this.collection, actor, options);
	}

	get(id: string, actor: AdminIdentity): Promise<DataRecord | null> {
		return dataStore.get(this.collection, id, actor);
	}

	create(input: Record<string, unknown>, actor: AdminIdentity): Promise<DataRecord> {
		return dataStore.create(this.collection, input, actor);
	}

	update(
		id: string,
		input: Record<string, unknown>,
		actor: AdminIdentity,
		replace = false,
	): Promise<DataRecord | null> {
		return dataStore.update(this.collection, id, input, actor, replace);
	}

	remove(id: string, actor: AdminIdentity): Promise<DataRecord | null> {
		return dataStore.remove(this.collection, id, actor);
	}

	validate(input: Record<string, unknown>, partial = false): string | null {
		return validateRecordInput(this.collection, input, partial);
	}
}
