const Task = require('../models/Task');
const Project = require('../models/Project');

exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const [totalTasks, completedTasks, inProgressTasks, overdueTasks, totalProjects] = await Promise.all([
      Task.countDocuments({ createdBy: userId }),
      Task.countDocuments({ createdBy: userId, status: 'done' }),
      Task.countDocuments({ createdBy: userId, status: 'in-progress' }),
      Task.countDocuments({ createdBy: userId, dueDate: { $lt: new Date() }, status: { $ne: 'done' } }),
      Project.countDocuments({ owner: userId })
    ]);
    const priorityStats = await Task.aggregate([
      { $match: { createdBy: userId } },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weeklyActivity = await Task.aggregate([
      { $match: { createdBy: userId, createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    res.json({
      totalTasks, completedTasks, inProgressTasks, overdueTasks, totalProjects,
      completionRate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
      priorityStats, weeklyActivity
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
