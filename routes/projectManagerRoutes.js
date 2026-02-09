const express = require('express');
const path = require('path');
const router = express.Router();
const { requireProjectManager } = require('../middleware/authMiddleware');
const projectManagerController = require('../controllers/projectManagerController');

// All project-manager routes require project manager role
router.get('/dashboard', requireProjectManager, projectManagerController.getDashboard);
router.get('/projects', requireProjectManager, projectManagerController.getProjectsPage);
router.get('/pending-requests', requireProjectManager, projectManagerController.getPendingRequestsPage);
router.get('/team-members', requireProjectManager, projectManagerController.getTeamMembersPage);
router.get('/projects/:id', requireProjectManager, projectManagerController.getProjectDetailPage);
router.get('/projects/:id/new-meeting-agenda', requireProjectManager, projectManagerController.getNewMeetingAgendaPage);
router.get('/meeting-minutes', requireProjectManager, projectManagerController.getMeetingMinutesArchivePage);

// API for org dropdown + PM dashboard stats
router.get('/api/my-organizations', requireProjectManager, projectManagerController.getMyOrganizations);
router.get('/api/dashboard-stats', requireProjectManager, projectManagerController.getDashboardStats);

// API for project form: org members (team members dropdown)
router.get('/api/organizations/:orgId/members', requireProjectManager, projectManagerController.getOrgMembers);

// API projects list + create
router.get('/api/projects', requireProjectManager, projectManagerController.listProjects);
router.get('/api/projects/:id', requireProjectManager, projectManagerController.getProjectById);
router.post('/api/projects', requireProjectManager, projectManagerController.createProject);

router.get('/api/pending-requests', requireProjectManager, projectManagerController.getPendingJoinRequests);
router.post('/api/requests/:id/approve', requireProjectManager, projectManagerController.approveJoinRequest);
router.post('/api/requests/:id/reject', requireProjectManager, projectManagerController.rejectJoinRequest);
router.post('/api/projects/:id/add-member', requireProjectManager, projectManagerController.addProjectMember);
router.post('/api/projects/:id/remove-member', requireProjectManager, projectManagerController.removeProjectMember);
router.get('/api/team-members', requireProjectManager, projectManagerController.getTeamMembersApi);

// Meeting Agenda APIs
router.post('/api/projects/:id/meetings', requireProjectManager, projectManagerController.createMeetingAgenda);
router.get('/api/projects/:id/meetings', requireProjectManager, projectManagerController.getMeetingAgendas);

// Meeting Minutes APIs
router.post('/api/projects/:id/minutes', requireProjectManager, projectManagerController.saveMeetingMinutes);
router.get('/api/projects/:id/minutes', requireProjectManager, projectManagerController.getMeetingMinutes);
router.get('/minutes/:id', requireProjectManager, projectManagerController.getMeetingMinutesDetailPage);
router.get('/api/minutes/:id', requireProjectManager, projectManagerController.getMeetingMinutesDetail);
router.get('/api/all-meeting-minutes', requireProjectManager, projectManagerController.getAllMeetingMinutes);

router.get('/api/projects/:id/objectives', requireProjectManager, projectManagerController.getProjectObjectives);
router.post('/api/projects/:id/objectives', requireProjectManager, projectManagerController.addProjectObjective);
router.delete('/api/projects/:id/objectives/:objectiveId', requireProjectManager, projectManagerController.deleteProjectObjective);
router.patch('/api/projects/:id/objectives/:objectiveId/key-results/:krId', requireProjectManager, projectManagerController.updateKeyResultProgress);

// Project Update & Action Items APIs
router.put('/api/projects/:id', requireProjectManager, projectManagerController.updateProject);
router.patch('/api/action-items/:id', requireProjectManager, projectManagerController.updateActionItemStatus);
router.get('/api/projects/:id/action-items', requireProjectManager, projectManagerController.getProjectActionItems);

// Redirect /project-manager to /project-manager/dashboard
router.get('/', (req, res) => {
  res.redirect('/project-manager/dashboard');
});

module.exports = router;
