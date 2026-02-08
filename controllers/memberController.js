const path = require('path');
const User = require('../models/user');
const Organization = require('../models/organization');
const Project = require('../models/project');
const ProjectJoinRequest = require('../models/projectJoinRequest');
const MeetingAgenda = require('../models/meetingAgenda');
const MeetingMinutes = require('../models/meetingMinutes');

// GET /member/dashboard
exports.getDashboard = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'member', 'dashboard.html'));
};

// GET /member/projects (Browse Projects page)
exports.getProjectsPage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'member', 'projects.html'));
};

// GET /member/api/my-organizations - member's organization (for dropdown)
exports.getMyOrganizations = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const user = await User.findById(userId).select('organization role');
    if (!user || user.role !== 'member') return res.status(403).json({ message: 'Access denied.' });

    const orgIds = user.organization ? [user.organization] : [];
    if (orgIds.length === 0) return res.json({ organizations: [] });

    const organizations = await Organization.find({ _id: { $in: orgIds }, status: 'ACTIVE' })
      .select('name logoUrl _id')
      .lean();

    res.json({ organizations });
  } catch (err) {
    console.error('Error fetching member organizations:', err);
    res.status(500).json({ message: 'Failed to fetch organizations.' });
  }
};

// GET /member/api/projects - all projects in member's organization (to browse)
exports.getOrgProjects = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const member = await User.findById(userId).select('organization role');
    if (!member || member.role !== 'member') return res.status(403).json({ message: 'Access denied.' });

    if (!member.organization) return res.json({ projects: [], requests: [] });

    const projects = await Project.find({ organization: member.organization })
      .select('name description status priority startDate endDate _id teamMembers')
      .sort({ createdAt: -1 })
      .lean();

    const requestMap = {};
    const requests = await ProjectJoinRequest.find({
      user: userId,
      project: { $in: projects.map((p) => p._id) },
    })
      .select('project status')
      .lean();
    requests.forEach((r) => {
      requestMap[r.project.toString()] = r.status;
    });

    const memberInProject = {};
    projects.forEach((p) => {
      const inTeam = (p.teamMembers || []).some((id) => id.toString() === userId);
      if (inTeam) memberInProject[p._id.toString()] = true;
    });

    const projectsClean = projects.map((p) => {
      const { teamMembers, ...rest } = p;
      return rest;
    });

    res.json({
      projects: projectsClean,
      requestStatusByProject: requestMap,
      memberInProject,
    });
  } catch (err) {
    console.error('Error fetching org projects:', err);
    res.status(500).json({ message: 'Failed to fetch projects.' });
  }
};

// POST /member/api/projects/:id/request-join - request to join a project (status = Pending)
exports.requestToJoin = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const member = await User.findById(userId).select('organization role');
    if (!member || member.role !== 'member') return res.status(403).json({ message: 'Access denied.' });

    const projectId = req.params.id;
    const project = await Project.findById(projectId).select('organization teamMembers');
    if (!project || project.organization.toString() !== member.organization?.toString()) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    if (project.teamMembers.some((id) => id.toString() === userId)) {
      return res.status(400).json({ message: 'You are already in this project.' });
    }

    const existing = await ProjectJoinRequest.findOne({ project: projectId, user: userId });
    if (existing) {
      if (existing.status === 'Pending') return res.status(400).json({ message: 'Request already pending.' });
      if (existing.status === 'Approved') return res.status(400).json({ message: 'You are already in this project.' });
    }

    await ProjectJoinRequest.findOneAndUpdate(
      { project: projectId, user: userId },
      { $set: { status: 'Pending' } },
      { upsert: true, new: true }
    );

    res.status(201).json({ message: 'Request to join sent. Waiting for project manager approval.' });
  } catch (err) {
    console.error('Error requesting to join:', err);
    res.status(500).json({ message: 'Failed to send request.' });
  }
};

// GET /member/api/dashboard-stats - for member dashboard boxes
exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const member = await User.findById(userId).select('organization role');
    if (!member || member.role !== 'member') return res.status(403).json({ message: 'Access denied.' });

    const projectsJoined = await Project.countDocuments({
      organization: member.organization,
      teamMembers: userId,
    });
    const pendingRequests = await ProjectJoinRequest.countDocuments({ user: userId, status: 'Pending' });

    res.json({
      projectsJoined,
      pendingRequests,
    });
  } catch (err) {
    console.error('Error fetching member dashboard stats:', err);
    res.status(500).json({ message: 'Failed to fetch stats.' });
  }
};

// GET /member/projects/:id - Member's read-only project detail page
exports.getProjectDetailPage = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const projectId = req.params.id;

    const project = await Project.findById(projectId);
    if (!project || !project.teamMembers.some((id) => id.toString() === userId)) {
      return res.redirect('/member/projects');
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.sendFile(path.join(__dirname, '..', 'views', 'member', 'project.html'));
  } catch (err) {
    console.error('Error serving member project detail:', err);
    res.redirect('/member/projects');
  }
};

// GET /member/api/projects/:id/objectives - Read-only objectives
exports.getProjectObjectives = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const projectId = req.params.id;

    const project = await Project.findById(projectId).select('objectives teamMembers');
    if (!project || !project.teamMembers.some((id) => id.toString() === userId)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({ success: true, objectives: project.objectives || [] });
  } catch (err) {
    console.error('Error fetching objectives for member:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /member/api/projects/:id/meetings - Read-only meeting agendas
exports.getMeetingAgendas = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const projectId = req.params.id;

    const project = await Project.findById(projectId).select('teamMembers');
    if (!project || !project.teamMembers.some((id) => id.toString() === userId)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const allMeetings = await MeetingAgenda.find({ project: projectId })
      .sort({ date: 1, time: 1 })
      .lean();

    const upcomingMeetings = [];
    const pastMeetings = [];

    allMeetings.forEach((meeting) => {
      if (meeting.status === 'Upcoming') {
        upcomingMeetings.push(meeting);
      } else {
        pastMeetings.push(meeting);
      }
    });

    res.json({ upcomingMeetings, pastMeetings });
  } catch (err) {
    console.error('Error fetching meetings for member:', err);
    res.status(500).json({ message: 'Failed to fetch meetings.' });
  }
};

// GET /member/api/projects/:id/minutes - Read-only meeting minutes
exports.getMeetingMinutes = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const projectId = req.params.id;

    const project = await Project.findById(projectId).select('teamMembers');
    if (!project || !project.teamMembers.some((id) => id.toString() === userId)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const minutes = await MeetingMinutes.find({ project: projectId })
      .populate('meetingAgenda', 'title date time')
      .populate('recordedBy', 'fullName')
      .sort({ date: -1 });

    res.json({ success: true, minutes });
  } catch (err) {
    console.error('Error fetching minutes for member:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// GET /member/api/my-projects - Only projects joined by the member
exports.getMyProjects = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const member = await User.findById(userId).select('organization role');
    if (!member || member.role !== 'member') return res.status(403).json({ message: 'Access denied.' });

    const projects = await Project.find({
      organization: member.organization,
      teamMembers: userId
    }).select('name description status priority _id').lean();

    res.json({ projects });
  } catch (err) {
    console.error('Error fetching member projects:', err);
    res.status(500).json({ message: 'Failed to fetch projects.' });
  }
};
