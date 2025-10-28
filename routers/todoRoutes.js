const express = require('express');
const router = express.Router();
const todoController = require('../controllers/todoController');
const { authenticateToken, requireAuth } = require('../middleware/auth');
const { validateTodo } = require('../middleware/validation');

// Apply authentication to all routes
router.use(authenticateToken);
router.use(requireAuth);

router.get('/', todoController.getTodos);
router.get('/stats', todoController.getStats);
router.get('/:id', todoController.getTodo);
router.post('/', validateTodo, todoController.createTodo);
router.put('/:id', validateTodo, todoController.updateTodo);
router.delete('/:id', todoController.deleteTodo);
router.patch('/:id/toggle', todoController.toggleTodo);
router.patch('/bulk/update', todoController.bulkUpdate);
router.delete('/bulk/delete', todoController.bulkDelete);

module.exports = router;