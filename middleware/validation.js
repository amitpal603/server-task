exports.validateRegister = (req, res, next) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }

  // Username validation
  const usernameRegex = /^[a-zA-Z][a-zA-Z0-9_-]{2,29}$/;
  if (!usernameRegex.test(username)) {
    return res.status(400).json({
      success: false,
      message: 'Username must start with a letter, be 3-30 characters long, and can only contain letters, numbers, underscores, and hyphens'
    });
  }

  

  // Password validation
  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long'
    });
  }

  next();
};

exports.validateTodo = (req, res, next) => {
  const { title, priority, dueDate } = req.body;

  if (!title || title.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Todo title is required'
    });
  }

  if (title.length > 255) {
    return res.status(400).json({
      success: false,
      message: 'Todo title must be less than 255 characters'
    });
  }

  if (priority && !['low', 'medium', 'high'].includes(priority)) {
    return res.status(400).json({
      success: false,
      message: 'Priority must be low, medium, or high'
    });
  }

  if (dueDate && isNaN(new Date(dueDate).getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid due date'
    });
  }

  next();
};