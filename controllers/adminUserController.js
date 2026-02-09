const User = require('../models/user');
const Organization = require('../models/organization');

// GET /admin/api/pending-users - list pending project managers and members
exports.getPendingUsers = async (req, res) => {
  try {
    const pendingUsers = await User.find({ status: 'PENDING', role: { $in: ['member', 'project_manager'] } })
      .populate('organization', 'name')
      .select('name email role organization createdAt')
      .sort({ createdAt: -1 });

    const projectManagers = pendingUsers.filter((u) => u.role === 'project_manager');
    const members = pendingUsers.filter((u) => u.role === 'member');

    res.json({
      projectManagers,
      members,
    });
  } catch (err) {
    console.error('Error fetching pending users:', err);
    res.status(500).json({ message: 'Failed to fetch pending users.' });
  }
};

// GET /admin/api/approved-users - list approved project managers and members
exports.getApprovedUsers = async (req, res) => {
  try {
    const approvedUsers = await User.find({
      status: 'APPROVED',
      role: { $in: ['member', 'project_manager'] },
    })
      .populate('organization', 'name')
      .select('name email role organization createdAt')
      .sort({ createdAt: -1 });

    const projectManagers = approvedUsers.filter((u) => u.role === 'project_manager');
    const members = approvedUsers.filter((u) => u.role === 'member');

    res.json({
      projectManagers,
      members,
    });
  } catch (err) {
    console.error('Error fetching approved users:', err);
    res.status(500).json({ message: 'Failed to fetch approved users.' });
  }
};

// POST /admin/api/users/:id/approve - approve a pending user
exports.approveUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.status = 'APPROVED';
    await user.save();
    res.json({
      message: 'User approved successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: user.organization,
        status: user.status,
      },
    });
  } catch (err) {
    console.error('Error approving user:', err);
    res.status(500).json({ message: 'Failed to approve user.' });
  }
};

// POST /admin/api/users/:id/deny - deny/reject a pending user
exports.denyUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.status = 'REJECTED';
    await user.save();

    res.json({
      message: 'User denied successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: user.organization,
        status: user.status,
      },
    });
  } catch (err) {
    console.error('Error denying user:', err);
    res.status(500).json({ message: 'Failed to deny user.' });
  }
};

// GET /admin/api/dashboard-stats - get dashboard statistics
exports.getDashboardStats = async (req, res) => {
  try {
    const totalOrganizations = await Organization.countDocuments();
    const totalProjectManagers = await User.countDocuments({ role: 'project_manager' });
    const totalMembers = await User.countDocuments({ role: 'member' });

    res.json({
      totalOrganizations,
      totalProjectManagers,
      totalMembers,
    });
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    res.status(500).json({ message: 'Failed to fetch dashboard statistics.' });
  }
};

