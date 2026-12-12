import { Router } from "express";
import { requireAdmin } from "../../middleware/auth.middleware";
import { todosController } from "./todos.controller";
import { validateCreateTodo, validateUpdateTodo } from "./todos.validator";

const router = Router();

router.use(requireAdmin);
router.get("/", todosController.getTodos);
router.post("/", validateCreateTodo, todosController.createTodo);
router.get("/:id", todosController.getTodoById);
router.put("/:id", validateUpdateTodo, todosController.updateTodo);
router.delete("/:id", todosController.deleteTodo);

export const todosRoutes = router;
