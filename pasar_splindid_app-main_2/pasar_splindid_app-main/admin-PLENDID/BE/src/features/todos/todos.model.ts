import { dataStore } from "../../data-store";

export const todosModel = {
	getByUserId: dataStore.listTodos.bind(dataStore),
	getById: dataStore.getTodoById.bind(dataStore),
	create: dataStore.createTodo.bind(dataStore),
	update: dataStore.updateTodo.bind(dataStore),
	delete: dataStore.deleteTodo.bind(dataStore),
};
