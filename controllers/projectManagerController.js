const path = require('path');
const User = require('../models/user');
const Organization = require('../models/organization');
const Project = require('../models/project');
const ProjectJoinRequest = require('../models/projectJoinRequest');
const MeetingAgenda = require('../models/meetingAgenda');
const MeetingMinutes = require('../models/meetingMinutes');
const ActionItem = require('../models/actionItem');

// GET /project-manager/dashboard - project manager dashboard page
exports.getDashboard = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'project-manager', 'dashboard.html'));
};

// GET /project-manager/projects - project manager projects list page (separate file)
exports.getProjectsPage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'project-manager', 'projects.html'));
};

// GET /project-manager/projects/:id - single project page (access checked in API when page fetches)
exports.getProjectDetailPage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'project-manager', 'project.html'));
};

// GET /project-manager/pending-requests - page to approve/reject member join requests
exports.getPendingRequestsPage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'project-manager', 'pending-requests.html'));
};

// GET /project-manager/team-members - page to view all team members
exports.getTeamMembersPage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'project-manager', 'team-members.html'));
};

// GET /project-manager/meeting-minutes - page to view all meeting minutes
exports.getMeetingMinutesArchivePage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'project-manager', 'view-meeting-minutes.html'));
};

// GET /project-manager/projects/:id/new-meeting-agenda - page to create new meeting agenda
exports.getNewMeetingAgendaPage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'project-manager', 'new-meeting-agenda.html'));
};

// GET /project-manager/api/my-organizations - list organizations for current PM (for dropdown)
exports.getMyOrganizations = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Not authenticated.' });
    }

    const user = await User.findById(userId).select('organization role');
    if (!user || user.role !== 'project_manager') {
      return res.status(403).json({ message: 'Access denied.' });
    }
    // Single org for now; if multiple later, use user.organizations array
    const orgIds = user.organization ? [user.organization] : [];
    if (orgIds.length === 0) {
      return res.json({ organizations: [] });
    }
    const organizations = await Organization.find({ _id: { $in: orgIds }, status: 'ACTIVE' })
      .select('name logoUrl _id')
      .lean();

    res.json({ organizations });
  } catch (err) {
    console.error('Error fetching PM organizations:', err);
    res.status(500).json({ message: 'Failed to fetch organizations.' });
  }
};

// GET /project-manager/api/organizations/:orgId/members - team members in org (for project form)
exports.getOrgMembers = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
    
      return res.status(401).json({ message: 'Not authenticated.' });
    
    }

    const user = await User.findById(userId).select('organization role');
    
    if (!user || user.role !== 'project_manager') {
    
      return res.status(403).json({ message: 'Access denied.' });
    
    }


    const orgId = req.params.orgId;
    
    if (!orgId || user.organization?.toString() !== orgId) {
    
      return res.status(403).json({ message: 'You can only load members from your organization.' });
    
    }

    const members = await User.find({
      organization: orgId,
      role: 'member',
      status: 'APPROVED',
    })
      .select('name email _id')
      .sort({ name: 1 })
      .lean();

    res.json({ members });
  } catch (err) {
    console.error('Error fetching org members:', err);
    res.status(500).json({ message: 'Failed to fetch members.' });
  }
};

// POST /project-manager/api/projects - create project
exports.createProject = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Not authenticated.' });
    }

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const {
      name,
      description,
      status,
      priority,
      startDate,
      endDate,
      projectLead,
      teamMembers,
      organization: orgId,
    
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Project name is required.' });
    }

    if (!orgId || pm.organization?.toString() !== orgId) {
      return res.status(400).json({ message: 'Invalid organization.' });
    }

    const project = new Project({
      name: name.trim(),
      description: (description || '').trim(),
      status: status || 'Planning',
      priority: priority || 'Medium',
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      projectLead: projectLead || userId,
      teamMembers: Array.isArray(teamMembers) ? teamMembers : [],
      organization: orgId,
      createdBy: userId,
    });
    
    await project.save();

    res.status(201).json({
      message: 'Project created successfully.',
      project: {
        id: project._id,
        name: project.name,
        status: project.status,
        priority: project.priority,
        startDate: project.startDate,
        endDate: project.endDate,
      },
    });
  } catch (err) {
    console.error('Error creating project:', err);
    res.status(500).json({ message: 'Failed to create project.' });
  }
};

// GET /project-manager/api/dashboard-stats - for PM dashboard boxes
exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const totalProjects = await Project.countDocuments({ organization: pm.organization, createdBy: userId });
    const activeProjects = await Project.countDocuments({
      organization: pm.organization,
      createdBy: userId,
      status: 'Active',
    });
    const teamMembers = await User.countDocuments({
      organization: pm.organization,
      role: 'member',
      status: 'APPROVED',
    });

    res.json({
      totalProjects,
      activeProjects,
      teamMembers,
    });
  } catch (err) {
    console.error('Error fetching PM dashboard stats:', err);
    res.status(500).json({ message: 'Failed to fetch stats.' });
  }
};

// GET /project-manager/api/projects - list projects for current PM's organization
exports.listProjects = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Not authenticated.' });
    }

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    if (!pm.organization) {
      return res.json({ projects: [] });
    }

    const projects = await Project.find({ organization: pm.organization, createdBy: userId })
      .select('name description status priority startDate endDate createdAt displayId')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ projects });
  } catch (err) {
    console.error('Error fetching projects:', err);
    res.status(500).json({ message: 'Failed to fetch projects.' });
  }
};

// GET /project-manager/api/projects/:id - single project (for detail page)
exports.getProjectById = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const project = await Project.findById(req.params.id)
      .populate('projectLead', 'name email')
      .populate('teamMembers', 'name email')
      .select('name description status priority startDate endDate organization projectLead teamMembers createdBy displayId')
      .lean();
    if (!project || project.organization.toString() !== pm.organization?.toString() || project.createdBy.toString() !== userId) {
      return res.status(404).json({ message: 'Project not found.' });
    }
    res.json({ project });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch project.' });
  }
};

// GET /project-manager/api/pending-requests - join requests for PM's projects
exports.getPendingJoinRequests = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const pmProjects = await Project.find({ createdBy: userId }).select('_id').lean();
    const pmProjectIds = pmProjects.map((p) => p._id);

    const requests = await ProjectJoinRequest.find({
      status: 'Pending',
      project: { $in: pmProjectIds },
    })
      .populate('project', 'name _id')
      .populate('user', 'name email _id')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ requests });
  } catch (err) {
    console.error('Error fetching pending requests:', err);
    res.status(500).json({ message: 'Failed to fetch requests.' });
  }
};

// POST /project-manager/api/requests/:id/approve - approve join request (add member to project)
exports.approveJoinRequest = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const request = await ProjectJoinRequest.findById(req.params.id).populate('project');
    if (!request || request.status !== 'Pending') {
      return res.status(404).json({ message: 'Request not found or already processed.' });
    }

    const project = await Project.findById(request.project._id);
    if (!project || project.createdBy.toString() !== userId) {
      return res.status(403).json({ message: 'Not your project.' });
    }

    const memberId = request.user;
    if (!project.teamMembers.includes(memberId)) {
      project.teamMembers.push(memberId);
      await project.save();
    }

    request.status = 'Approved';
    request.respondedBy = userId;
    request.respondedAt = new Date();
    await request.save();

    res.json({ message: 'Request approved. Member has been added to the project.' });
  } catch (err) {
    console.error('Error approving request:', err);
    res.status(500).json({ message: 'Failed to approve request.' });
  }
};

// POST /project-manager/api/requests/:id/reject - reject join request (delete request)
exports.rejectJoinRequest = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const request = await ProjectJoinRequest.findById(req.params.id).populate('project');
    if (!request || request.status !== 'Pending') {
      return res.status(404).json({ message: 'Request not found or already processed.' });
    }

    const project = await Project.findById(request.project._id);
    if (!project || project.createdBy.toString() !== userId) {
      return res.status(403).json({ message: 'Not your project.' });
    }

    await ProjectJoinRequest.findByIdAndDelete(req.params.id);
    res.json({ message: 'Request rejected.' });
  } catch (err) {
    console.error('Error rejecting request:', err);
    res.status(500).json({ message: 'Failed to reject request.' });
  }
};

// POST /project-manager/api/projects/:id/add-member - manually add a member to project
exports.addProjectMember = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const { memberId } = req.body;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });
    if (!memberId) return res.status(400).json({ message: 'Member is required.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const project = await Project.findById(req.params.id);
    if (!project || project.createdBy.toString() !== userId) {
      return res.status(403).json({ message: 'Not your project.' });
    }

    // Verify member exists, is member role, approved, same org
    const member = await User.findById(memberId).select('role status organization');
    if (!member || member.role !== 'member' || member.status !== 'APPROVED') {
      return res.status(400).json({ message: 'Invalid member.' });
    }
    if (member.organization?.toString() !== project.organization?.toString()) {
      return res.status(400).json({ message: 'Member must be in the same organization.' });
    }

    const already = project.teamMembers.some((id) => id.toString() === memberId);
    if (already) {
      return res.status(400).json({ message: 'Member already in project.' });
    }

    project.teamMembers.push(memberId);
    await project.save();

    res.json({ message: 'Member added to project.' });
  } catch (err) {
    console.error('Error adding member:', err);
    res.status(500).json({ message: 'Failed to add member.' });
  }
};

// POST /project-manager/api/projects/:id/remove-member - remove a member from project
exports.removeProjectMember = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const { memberId } = req.body;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });
    if (!memberId) return res.status(400).json({ message: 'Member is required.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const project = await Project.findById(req.params.id);
    if (!project || project.createdBy.toString() !== userId) {
      return res.status(403).json({ message: 'Not your project.' });
    }

    const idx = project.teamMembers.findIndex((id) => id.toString() === memberId);
    if (idx === -1) {
      return res.status(400).json({ message: 'Member not found in project.' });
    }

    project.teamMembers.splice(idx, 1);
    await project.save();

    res.json({ message: 'Member removed from project.' });
  } catch (err) {
    console.error('Error removing member:', err);
    res.status(500).json({ message: 'Failed to remove member.' });
  }
};

// GET /project-manager/api/team-members - list all team members with their project names
exports.getTeamMembersApi = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    // Get all projects created by this PM
    const projects = await Project.find({ createdBy: userId })
      .populate('teamMembers', 'name email role')
      .select('name teamMembers')
      .lean();

    // Build a flat list of team members with their project names
    const teamMembersMap = new Map();

    projects.forEach(function (project) {
      (project.teamMembers || []).forEach(function (member) {
        const key = member._id.toString();
        if (teamMembersMap.has(key)) {
          // Member is in multiple projects, append project name
          const existing = teamMembersMap.get(key);
          existing.projectName += ', ' + project.name;
        } else {
          teamMembersMap.set(key, {
            _id: member._id,
            name: member.name || '',
            email: member.email || '',
            role: 'Member',
            projectName: project.name || '',
          });
        }
      });
    });

    const teamMembers = Array.from(teamMembersMap.values());

    res.json({ teamMembers });
  } catch (err) {
    console.error('Error fetching team members:', err);
    res.status(500).json({ message: 'Failed to fetch team members.' });
  }
};

// POST /project-manager/api/projects/:id/meetings - create meeting agenda
exports.createMeetingAgenda = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const projectId = req.params.id;
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    // Check if project belongs to same organization as PM
    if (pm.organization && project.organization &&
      project.organization.toString() !== pm.organization.toString()) {
      return res.status(403).json({ message: 'Not authorized for this project.' });
    }

    const {
      title,
      topicArea,
      location,
      date,
      time,
      moderator,
      duration,
      participants,
      description,
      agendaItems
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Meeting title is required.' });
    }
    if (!location || !location.trim()) {
      return res.status(400).json({ message: 'Location is required.' });
    }
    if (!date) {
      return res.status(400).json({ message: 'Date is required.' });
    }
    if (!time) {
      return res.status(400).json({ message: 'Time is required.' });
    }
    if (!moderator) {
      return res.status(400).json({ message: 'Moderator is required.' });
    }

    const meeting = new MeetingAgenda({
      project: projectId,
      title: title.trim(),
      topicArea: topicArea || 'Other',
      location: location.trim(),
      date: new Date(date),
      time: time,
      moderator: moderator,
      duration: duration || '',
      participants: participants || '',
      description: description || '',
      agendaItems: Array.isArray(agendaItems) ? agendaItems : [],
      status: 'Upcoming',
      createdBy: userId
    });

    await meeting.save();

    res.status(201).json({
      message: 'Meeting agenda created successfully.',
      meeting: {
        id: meeting._id,
        title: meeting.title,
        date: meeting.date,
        time: meeting.time,
        status: meeting.status
      }
    });
  } catch (err) {
    console.error('Error creating meeting agenda:', err.message, err.stack);
    res.status(500).json({ message: 'Failed to create meeting agenda: ' + err.message });
  }
};

// GET /project-manager/api/projects/:id/meetings - get all meeting agendas for a project
exports.getMeetingAgendas = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const projectId = req.params.id;
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    // Check if project belongs to same organization as PM
    if (pm.organization && project.organization &&
      project.organization.toString() !== pm.organization.toString()) {
      return res.status(403).json({ message: 'Not authorized for this project.' });
    }

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    // Get all meetings for this project
    const allMeetings = await MeetingAgenda.find({ project: projectId })
      .sort({ date: 1, time: 1 })
      .lean();

    // Split into upcoming and past meetings
    const upcomingMeetings = [];
    const pastMeetings = [];

    allMeetings.forEach(meeting => {
      // Use status to determine upcoming vs past
      if (meeting.status === 'Upcoming') {
        upcomingMeetings.push({
          _id: meeting._id,
          title: meeting.title,
          date: meeting.date,
          time: meeting.time,
          description: meeting.description,
          location: meeting.location,
          moderator: meeting.moderator,
          duration: meeting.duration,
          participants: meeting.participants,
          status: meeting.status,
          agendaItems: meeting.agendaItems
        });
      } else {
        // Completed or Cancelled meetings go to past
        pastMeetings.push({
          _id: meeting._id,
          title: meeting.title,
          date: meeting.date,
          time: meeting.time,
          status: meeting.status
        });
      }
    });

    res.json({
      upcomingMeetings,
      pastMeetings
    });
  } catch (err) {
    console.error('Error fetching meeting agendas:', err.message, err.stack);
    res.status(500).json({ message: 'Failed to fetch meeting agendas: ' + err.message });
  }
};

// POST /project-manager/api/projects/:id/minutes - Save meeting minutes
exports.saveMeetingMinutes = async (req, res) => {
  try {
    const { meetingId, projectId, notes } = req.body;
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authenticated.' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const meetingAgenda = await MeetingAgenda.findById(meetingId);
    if (!meetingAgenda) {
      return res.status(404).json({ success: false, message: 'Meeting agenda not found.' });
    }

    // Create Meeting Minutes
    const minutes = new MeetingMinutes({
      meetingAgenda: meetingId,
      project: projectId,
      organization: project.organization,
      discussionNotes: notes.map(n => ({
        agendaItemTitle: n.agendaItemTitle,
        notes: n.discussionNotes || ''
      })),
      recordedBy: userId,
      date: new Date()
    });

    await minutes.save();

    // Create Action Items
    const actionItemIds = [];
    if (notes && notes.length > 0) {
      for (const note of notes) {
        if (note.actionItems && note.actionItems.length > 0) {
          for (const action of note.actionItems) {
            const actionItem = new ActionItem({
              project: projectId,
              meetingMinutes: minutes._id,
              description: action.description,
              responsible: action.responsible,
              dueDate: action.dueDate ? new Date(action.dueDate) : null,
              status: 'Pending'
            });
            await actionItem.save();
            actionItemIds.push(actionItem._id);
          }
        }
      }
    }

    // Update minutes with action item references
    minutes.actionItems = actionItemIds;
    await minutes.save();

    // Update meeting agenda status
    meetingAgenda.status = 'Completed';
    await meetingAgenda.save();

    res.status(200).json({ success: true, message: 'Meeting minutes saved successfully!', minutesId: minutes._id });
  } catch (error) {
    console.error('Error saving meeting minutes:', error);
    res.status(500).json({ success: false, message: 'Server error while saving minutes.' });
  }
};

// GET /project-manager/api/projects/:id/minutes - Get meeting minutes for a project
exports.getMeetingMinutes = async (req, res) => {
  try {
    const projectId = req.params.id;
    const minutes = await MeetingMinutes.find({ project: projectId })
      .populate('meetingAgenda', 'title date time')
      .populate('recordedBy', 'fullName')
      .sort({ date: -1 });

    res.status(200).json({ success: true, minutes });
  } catch (error) {
    console.error('Error in getMeetingMinutes:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching minutes.' });
  }
};

// GET /project-manager/minutes/:id - Detailed view page for meeting minutes
exports.getMeetingMinutesDetailPage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'views', 'project-manager', 'meeting-minutes-detail.html'));
};

// GET /project-manager/api/minutes/:id - Get detailed minutes data
exports.getMeetingMinutesDetail = async (req, res) => {
  try {
    const minutes = await MeetingMinutes.findById(req.params.id)
      .populate('meetingAgenda')
      .populate('recordedBy', 'fullName')
      .populate({ path: 'actionItems', model: 'ActionItem' })
      .populate('project', 'name');

    if (!minutes) {
      return res.status(404).json({ success: false, message: 'Minutes not found' });
    }

    res.json({ success: true, minutes });
  } catch (err) {
    console.error('Error getting minutes detail:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /project-manager/api/projects/:id/objectives - get all objectives for a project
exports.getProjectObjectives = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).select('objectives');
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    res.json({ success: true, objectives: project.objectives || [] });
  } catch (err) {
    console.error('Error getting objectives:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /project-manager/api/projects/:id/objectives - Add a new objective to a project
exports.addProjectObjective = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ success: false, message: 'Access denied.' });

    const { objective } = req.body;
    if (!objective || !objective.title) {
      return res.status(400).json({ success: false, message: 'Objective title is required.' });
    }

    const project = await Project.findById(req.params.id);
    if (!project || project.organization.toString() !== pm.organization?.toString() || project.createdBy.toString() !== userId) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    project.objectives.push(objective);
    await project.save();

    res.status(201).json({ success: true, objectives: project.objectives });
  } catch (err) {
    console.error('Error adding objective:', err);
    res.status(500).json({ success: false, message: 'Server error: ' + err.message });
  }
};

// PATCH /project-manager/api/projects/:id/objectives/:objectiveId/key-results/:krId - Update KR progress
exports.updateKeyResultProgress = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ success: false, message: 'Access denied.' });

    const { current, status } = req.body;
    const { id: projectId, objectiveId, krId } = req.params;

    const project = await Project.findById(projectId);
    if (!project || project.organization.toString() !== pm.organization?.toString() || project.createdBy.toString() !== userId) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const objective = project.objectives.id(objectiveId);
    if (!objective) return res.status(404).json({ success: false, message: 'Objective not found.' });

    const kr = objective.keyResults.id(krId);
    if (!kr) return res.status(404).json({ success: false, message: 'Key Result not found.' });

    if (typeof current === 'number') kr.current = current;
    if (status) kr.status = status;

    // Auto-update objective status if all KRs are completed?
    // For now, just update the KR.

    await project.save();
    res.json({ success: true, objective });
  } catch (err) {
    console.error('Error updating KR progress:', err);
    res.status(500).json({ success: false, message: 'Server error: ' + err.message });
  }
};

// DELETE /project-manager/api/projects/:id/objectives/:objectiveId - Remove an objective
exports.deleteProjectObjective = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ success: false, message: 'Access denied.' });

    const project = await Project.findById(req.params.id);
    if (!project || project.organization.toString() !== pm.organization?.toString() || project.createdBy.toString() !== userId) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    project.objectives.id(req.params.objectiveId).remove();
    await project.save();

    res.json({ success: true, message: 'Objective deleted successfully.' });
  } catch (err) {
    console.error('Error deleting objective:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /project-manager/api/all-meeting-minutes - Get all meeting minutes across PM's projects
exports.getAllMeetingMinutes = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ success: false, message: 'Access denied.' });

    const projects = await Project.find({ createdBy: userId }).select('_id');
    const projectIds = projects.map(p => p._id);

    const minutes = await MeetingMinutes.find({ project: { $in: projectIds } })
      .populate('meetingAgenda', 'title date time moderator')
      .populate('project', 'name')
      .populate('recordedBy', 'fullName')
      .populate('actionItems')
      .sort({ date: -1 });

    res.status(200).json({ success: true, minutes });
  } catch (error) {
    console.error('Error in getAllMeetingMinutes:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching all minutes.' });
  }
};

// PUT /project-manager/api/projects/:id - update project master data
exports.updateProject = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const { name, description, status, priority, startDate, endDate } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project || project.organization.toString() !== pm.organization?.toString() || project.createdBy.toString() !== userId) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    if (name) project.name = name.trim();
    if (description !== undefined) project.description = description.trim();
    if (status) project.status = status;
    if (priority) project.priority = priority;
    if (startDate) project.startDate = new Date(startDate);
    if (endDate) project.endDate = new Date(endDate);

    await project.save();
    res.json({ success: true, message: 'Project updated successfully.', project });
  } catch (err) {
    console.error('Error updating project:', err);
    res.status(500).json({ message: 'Failed to update project.' });
  }
};

// PATCH /project-manager/api/action-items/:id - update action item status
exports.updateActionItemStatus = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const { status } = req.body;
    if (!status) return res.status(400).json({ message: 'Status is required.' });

    // Find action item and check if it belongs to a project created by this PM
    const actionItem = await ActionItem.findById(req.params.id).populate('project');
    if (!actionItem || actionItem.project.createdBy.toString() !== userId) {
      return res.status(404).json({ message: 'Action item not found or not authorized.' });
    }

    // Normalize incoming status values and validate against schema enum
    const allowed = ['Pending', 'In Progress', 'Completed'];
    let newStatus = String(status).trim();
    const lc = newStatus.toLowerCase();

    // common UI synonyms -> canonical values
    if (lc === 'done' || lc === 'complete' || lc === 'completed') newStatus = 'Completed';
    else if (lc === 'in progress' || lc === 'in-progress' || lc === 'inprogress') newStatus = 'In Progress';
    else if (lc === 'pending' || lc === 'to do' || lc === 'todo') newStatus = 'Pending';

    if (!allowed.includes(newStatus)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }

    actionItem.status = newStatus;
    await actionItem.save();

    res.json({ success: true, message: 'Action item status updated.', actionItem });
  } catch (err) {
    console.error('Error updating action item:', err);
    res.status(500).json({ message: 'Failed to update action item.' });
  }
};

// GET /project-manager/api/projects/:id/action-items - get all action items for a project
exports.getProjectActionItems = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated.' });

    const pm = await User.findById(userId).select('organization role');
    if (!pm || pm.role !== 'project_manager') return res.status(403).json({ message: 'Access denied.' });

    const projectId = req.params.id;
    const project = await Project.findById(projectId);
    if (!project || project.createdBy.toString() !== userId) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const actionItems = await ActionItem.find({ project: projectId })
      .populate('meetingMinutes', 'date')
      .sort({ createdAt: -1 });

    res.json({ success: true, actionItems });
  } catch (err) {
    console.error('Error fetching project action items:', err);
    res.status(500).json({ message: 'Failed to fetch action items.' });
  }
};
