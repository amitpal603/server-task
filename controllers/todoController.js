const Todo = require('../models/Todo');
const mongoose = require('mongoose');

// Get all todos for current user
exports.getTodos = async (req, res) => {
  try {
    const userId = req.session.user?.id || req.userId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { user: userId };
    
    // Filter by completion status
    if (req.query.completed !== undefined) {
      filter.completed = req.query.completed === 'true';
    }

    // Filter by priority
    if (req.query.priority) {
      filter.priority = req.query.priority;
    }

    // Filter by category
    if (req.query.category) {
      filter.category = new RegExp(req.query.category, 'i');
    }

    // Filter by tags
    if (req.query.tags) {
      const tags = Array.isArray(req.query.tags) ? req.query.tags : [req.query.tags];
      filter.tags = { $in: tags };
    }

    // Search in title and description
    if (req.query.search) {
      filter.$or = [
        { title: new RegExp(req.query.search, 'i') },
        { description: new RegExp(req.query.search, 'i') }
      ];
    }

    // Date filters
    if (req.query.dueBefore) {
      filter.dueDate = { ...filter.dueDate, $lte: new Date(req.query.dueBefore) };
    }
    if (req.query.dueAfter) {
      filter.dueDate = { ...filter.dueDate, $gte: new Date(req.query.dueAfter) };
    }

    const todos = await Todo.find(filter)
      .sort({ [req.query.sortBy || 'createdAt']: parseInt(req.query.sortOrder) || -1 })
      .skip(skip)
      .limit(limit);

    const total = await Todo.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      todos,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching todos'
    });
  }
};

// Get single todo
exports.getTodo = async (req, res) => {
  try {
    const userId = req.session.user?.id || req.userId;
    const todo = await Todo.findOne({ 
      _id: req.params.id, 
      user: userId 
    });

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: 'Todo not found'
      });
    }

    res.json({
      success: true,
      todo
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching todo'
    });
  }
};

// Create new todo
exports.createTodo = async (req, res) => {
  try {
    const userId = req.session.user?.id || req.userId;
    
    const todoData = {
      ...req.body,
      user: userId
    };

    // Parse tags if it's a string
    if (typeof todoData.tags === 'string') {
      todoData.tags = todoData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
    }

    const todo = await Todo.create(todoData);

    res.status(201).json({
      success: true,
      message: 'Todo created successfully',
      todo
    });

  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating todo'
    });
  }
};

// Update todo
exports.updateTodo = async (req, res) => {
  try {
    const userId = req.session.user?.id || req.userId;
    
    const updateData = { ...req.body };
    
    // Parse tags if it's a string
    if (typeof updateData.tags === 'string') {
      updateData.tags = updateData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
    }

    const todo = await Todo.findOneAndUpdate(
      { _id: req.params.id, user: userId },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: 'Todo not found'
      });
    }

    res.json({
      success: true,
      message: 'Todo updated successfully',
      todo
    });

  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error updating todo'
    });
  }
};

// Delete todo
exports.deleteTodo = async (req, res) => {
  try {
    const userId = req.session.user?.id || req.userId;
    
    const todo = await Todo.findOneAndDelete({ 
      _id: req.params.id, 
      user: userId 
    });

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: 'Todo not found'
      });
    }

    res.json({
      success: true,
      message: 'Todo deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting todo'
    });
  }
};

// Toggle todo completion
exports.toggleTodo = async (req, res) => {
  try {
    const userId = req.session.user?.id || req.userId;
    
    const todo = await Todo.findOne({ 
      _id: req.params.id, 
      user: userId 
    });

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: 'Todo not found'
      });
    }

    todo.completed = !todo.completed;
    todo.completedAt = todo.completed ? new Date() : undefined;
    await todo.save();

    res.json({
      success: true,
      message: `Todo marked as ${todo.completed ? 'completed' : 'incomplete'}`,
      todo
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating todo'
    });
  }
};

// Get todo statistics
exports.getStats = async (req, res) => {
  try {
    const userId = req.session.user?.id || req.userId;
    
    const stats = await Todo.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: { $sum: { $cond: ['$completed', 1, 0] } },
          highPriority: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } },
          mediumPriority: { $sum: { $cond: [{ $eq: ['$priority', 'medium'] }, 1, 0] } },
          lowPriority: { $sum: { $cond: [{ $eq: ['$priority', 'low'] }, 1, 0] } },
          overdue: {
            $sum: {
              $cond: [
                { 
                  $and: [
                    { $ne: ['$dueDate', null] },
                    { $lt: ['$dueDate', new Date()] },
                    { $eq: ['$completed', false] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    const categoryStats = await Todo.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId), category: { $exists: true, $ne: '' } } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          completed: { $sum: { $cond: ['$completed', 1, 0] } }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const result = stats[0] || {
      total: 0,
      completed: 0,
      highPriority: 0,
      mediumPriority: 0,
      lowPriority: 0,
      overdue: 0
    };

    res.json({
      success: true,
      stats: {
        ...result,
        pending: result.total - result.completed,
        completionRate: result.total > 0 ? Math.round((result.completed / result.total) * 100) : 0
      },
      categories: categoryStats
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics'
    });
  }
};

// Bulk operations
exports.bulkUpdate = async (req, res) => {
  try {
    const userId = req.session.user?.id || req.userId;
    const { ids, updates } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Todo IDs are required'
      });
    }

    const result = await Todo.updateMany(
      { _id: { $in: ids }, user: userId },
      { $set: updates }
    );

    res.json({
      success: true,
      message: `${result.modifiedCount} todos updated successfully`,
      modifiedCount: result.modifiedCount
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error performing bulk update'
    });
  }
};

exports.bulkDelete = async (req, res) => {
  try {
    const userId = req.session.user?.id || req.userId;
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Todo IDs are required'
      });
    }

    const result = await Todo.deleteMany(
      { _id: { $in: ids }, user: userId }
    );

    res.json({
      success: true,
      message: `${result.deletedCount} todos deleted successfully`,
      deletedCount: result.deletedCount
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error performing bulk delete'
    });
  }
};