function loadPmCommon(basePath, currentPage) {
  var currentSelectedOrg = null;

  document.querySelectorAll('.admin-nav-item').forEach(function (a) {
    a.classList.remove('active');
    var href = a.getAttribute('href');
    if (href && (window.location.pathname.startsWith(href) || (href === basePath + '/projects' && window.location.pathname.includes('/projects/')))) {
      a.classList.add('active');
    }
  });

  // Helper to highlight active links (including those with tabs)
  function highlightActiveSubitem(selector) {
    var path = window.location.pathname;
    var search = window.location.search;
    document.querySelectorAll(selector).forEach(function (el) {
      if (el.tagName !== 'A') return;
      var href = el.getAttribute('href');
      if (!href) return;

      var fullHref = href;
      var currentFull = path + search;

      // Highlight if exact match or if it's the base project URL and we're on that project
      if (currentFull === fullHref || path === fullHref) {
        el.style.backgroundColor = '#eff6ff';
        el.style.color = 'rgb(3, 94, 252)';
        el.style.fontWeight = '600';
      }
    });
  }

  // Add styles for full-width archive view
  var style = document.createElement('style');
  style.innerHTML = `
    .archive-full-width {
      margin-left: 0 !important;
      padding: 20px !important;
      max-width: 100% !important;
    }
    @media print {
      .admin-sidebar, .admin-header, .meeting-action-btn, #projectTitle, #projectMeta, button {
        display: none !important;
      }
      .admin-main {
        margin: 0 !important;
        padding: 0 !important;
      }
    }
  `;
  document.head.appendChild(style);

  function setOrgSwitcherDisplay(org) {
    currentSelectedOrg = org;
    var wrap = document.getElementById('orgSwitcherPhotoWrap');
    var nameEl = document.getElementById('orgSwitcherName');
    if (!wrap || !nameEl) return;
    if (org.logoUrl) {
      wrap.innerHTML = '<img src="' + org.logoUrl + '" alt="" class="org-switcher-photo">';
    } else {
      wrap.innerHTML = '<span class="org-switcher-photo-placeholder">🏢</span>';
    }
    nameEl.textContent = org.name || 'Select organization';
  }

  window.getCurrentSelectedOrg = function () {
    return currentSelectedOrg;
  };

  fetch('/api/me')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var user = data.user || data;
      var avatar = document.getElementById('pmAvatar');
      if (avatar && user && user.name) {
        avatar.textContent = user.name[0].toUpperCase();
      }
    })
    .catch(function () { });

  fetch(basePath + '/api/my-organizations')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var orgs = data.organizations || [];
      var nameEl = document.getElementById('orgSwitcherName');
      var listEl = document.getElementById('orgDropdownList');
      if (orgs.length === 0) {
        if (nameEl) nameEl.textContent = 'No organization';
        if (listEl) listEl.innerHTML = '<div style="padding:12px;color:#6b7280;font-size:13px;">No organization assigned.</div>';
        return;
      }
      setOrgSwitcherDisplay(orgs[0]);
      listEl.innerHTML = '';
      orgs.forEach(function (org) {
        var div = document.createElement('div');
        div.className = 'org-dropdown-item';
        div.innerHTML = org.logoUrl
          ? '<img src="' + org.logoUrl + '" alt="" class="org-switcher-photo" style="width:36px;height:36px;"><span>' + (org.name || '') + '</span>'
          : '<span class="org-switcher-photo-placeholder" style="width:36px;height:36px;">🏢</span><span>' + (org.name || '') + '</span>';
        div.onclick = function () {
          setOrgSwitcherDisplay(org);
          listEl.classList.remove('open');
        };
        listEl.appendChild(div);
      });
      var btn = document.getElementById('orgSwitcherBtn');
      if (orgs.length <= 1 && btn) {
        var arrow = btn.querySelector('.org-switcher-arrow');
        if (arrow) arrow.style.visibility = 'hidden';
      }
    })
    .catch(function () {
      var nameEl = document.getElementById('orgSwitcherName');
      if (nameEl) nameEl.textContent = 'Error loading';
    });

  var orgBtn = document.getElementById('orgSwitcherBtn');
  if (orgBtn) {
    orgBtn.onclick = function (e) {
      e.stopPropagation();
      document.getElementById('orgDropdownList').classList.toggle('open');
    };
  }
  document.addEventListener('click', function () {
    var list = document.getElementById('orgDropdownList');
    if (list) list.classList.remove('open');
  });

  var themeToggle = document.getElementById('themeToggleBtn');
  var body = document.body;
  function applyTheme(theme) {
    if (theme === 'dark') {
      body.classList.add('theme-dark');
      body.classList.remove('theme-light');
    } else {
      body.classList.add('theme-light');
      body.classList.remove('theme-dark');
    }
  }
  var saved = localStorage.getItem('pm-theme') || 'light';
  applyTheme(saved);
  if (themeToggle) {
    themeToggle.onclick = function () {
      var next = body.classList.contains('theme-dark') ? 'light' : 'dark';
      applyTheme(next);
      localStorage.setItem('pm-theme', next);
    };
  }

  var avatar = document.getElementById('pmAvatar');
  var avatarMenu = document.getElementById('avatarMenu');
  var logoutBtn = document.getElementById('logoutMenuItem');
  if (avatar && avatarMenu) {
    avatar.onclick = function (e) {
      e.stopPropagation();
      avatarMenu.classList.toggle('open');
    };
  }
  if (logoutBtn) {
    logoutBtn.onclick = function () {
      fetch('/logout', { method: 'POST' }).then(function () {
        window.location.href = '/login';
      }).catch(function () {
        window.location.href = '/login';
      });
    };
  }
  document.addEventListener('click', function () {
    if (avatarMenu) avatarMenu.classList.remove('open');
  });

  // Projects submenu: dynamic fetch of projects
  document.querySelectorAll('.nav-toggle[data-target*="ProjectsSubmenu"]').forEach(function (toggle) {
    var targetId = toggle.getAttribute('data-target');
    var submenu = document.getElementById(targetId);
    if (!submenu) return;

    var isMember = (basePath === '/member');
    var apiUrl = isMember ? (basePath + '/api/my-projects') : (basePath + '/api/projects');

    // Detect if we should auto-expand Projects
    var isProjectPage = window.location.pathname.includes('/projects/');
    if (isProjectPage || window.location.pathname.endsWith('/projects')) {
      submenu.classList.add('open');
      toggle.classList.add('open');
    }

    toggle.addEventListener('click', async function () {
      var isOpen = submenu.classList.contains('open');
      if (isOpen) {
        submenu.classList.remove('open');
        toggle.classList.remove('open');
        return;
      }
      if (submenu.dataset.loaded === 'true') {
        submenu.classList.add('open');
        toggle.classList.add('open');
        return;
      }
      loadProjects();
    });

    async function loadProjects() {
      try {
        const res = await fetch(apiUrl);
        if (!res.ok) return;
        const data = await res.json();
        const projects = data.projects || [];
        renderProjects(projects);
      } catch (err) { console.error(err); }
    }

    function renderProjects(projects) {
      submenu.innerHTML = '';
      if (projects.length === 0) {
        submenu.innerHTML = '<div style="padding:6px 10px;color:#6b7280;font-size:12px;">No projects</div>';
      } else {
        projects.forEach(function (project) {
          var projectId = project._id;
          var name = project.name || 'Untitled';
          var isCurrentProject = window.location.pathname.includes('/projects/' + projectId);

          var item = document.createElement('div');
          item.className = 'admin-nav-subitem project-item';
          item.style.display = 'flex';
          item.style.alignItems = 'center';
          item.style.justifyContent = 'space-between';
          if (isCurrentProject) item.classList.add('open');
          item.innerHTML =
            '<div style="display:flex; align-items:center; gap:8px;">' +
            '<span class="project-dot"></span>' +
            '<span class="project-name">' + name + '</span>' +
            '</div>' +
            '<span class="chevron">' + (isCurrentProject ? '▾' : '▸') + '</span>';

          var sub = document.createElement('div');
          sub.className = 'admin-nav-submenu project-submenu';
          sub.style.marginLeft = '12px';
          if (isCurrentProject) sub.classList.add('open');

          // Deep Meeting Submenu
          var meetingOverviewsItem = document.createElement('div');
          meetingOverviewsItem.className = 'admin-nav-subitem';
          meetingOverviewsItem.style.display = 'flex';
          meetingOverviewsItem.style.alignItems = 'center';
          meetingOverviewsItem.style.justifyContent = 'space-between';
          meetingOverviewsItem.style.cursor = 'pointer';

          var meetingLink = document.createElement('a');
          meetingLink.href = basePath + '/projects/' + projectId + '?tab=meetings';
          meetingLink.textContent = isMember ? '📅 Meetings' : '📋 Meeting Overviews';
          meetingLink.style.color = 'inherit';
          meetingLink.style.textDecoration = 'none';
          meetingLink.style.flex = '1';

          var chevronBtn = document.createElement('span');
          chevronBtn.className = 'chevron';
          var isMeetingPage = isCurrentProject && (
            window.location.pathname.includes('new-meeting-agenda') ||
            window.location.search.includes('tab=meetings') ||
            window.location.search.includes('tab=record-minutes') ||
            window.location.search.includes('tab=view-minutes')
          );
          chevronBtn.textContent = isMeetingPage ? '▾' : '▸';
          chevronBtn.style.padding = '0 8px';

          meetingOverviewsItem.appendChild(meetingLink);
          meetingOverviewsItem.appendChild(chevronBtn);

          var meetingSubMenu = document.createElement('div');
          meetingSubMenu.className = 'admin-nav-submenu meeting-submenu';
          meetingSubMenu.style.marginLeft = '12px';
          meetingSubMenu.style.display = isMeetingPage ? 'block' : 'none';

          if (isMember) {
            meetingSubMenu.innerHTML =
              '<a href="' + basePath + '/projects/' + projectId + '?tab=meetings" class="admin-nav-subitem" style="font-size: 12px; padding-left: 20px;">📅 Upcoming Meetings</a>' +
              '<a href="' + basePath + '/projects/' + projectId + '?tab=view-minutes" class="admin-nav-subitem" style="font-size: 12px; padding-left: 20px;">📄 Meeting Minutes</a>';
          } else {
            meetingSubMenu.innerHTML =
              '<a href="' + basePath + '/projects/' + projectId + '/new-meeting-agenda" class="admin-nav-subitem" style="font-size: 12px; padding-left: 20px;">➕ New Meeting Agenda</a>' +
              '<a href="' + basePath + '/projects/' + projectId + '?tab=record-minutes" class="admin-nav-subitem" style="font-size: 12px; padding-left: 20px;">✍️ Record Meeting Minutes</a>' +
              '<a href="' + basePath + '/projects/' + projectId + '?tab=view-minutes" class="admin-nav-subitem" style="font-size: 12px; padding-left: 20px;">📄 View Meeting Minutes</a>';
          }

          chevronBtn.addEventListener('click', function (e) {
            e.preventDefault(); e.stopPropagation();
            var isOpen = meetingSubMenu.style.display === 'block';
            meetingSubMenu.style.display = isOpen ? 'none' : 'block';
            chevronBtn.textContent = isOpen ? '▸' : '▾';
          });

          meetingOverviewsItem.addEventListener('click', function (e) {
            if (e.target === meetingLink) return;
            e.preventDefault(); e.stopPropagation();
            var isOpen = meetingSubMenu.style.display === 'block';
            meetingSubMenu.style.display = isOpen ? 'none' : 'block';
            chevronBtn.textContent = isOpen ? '▸' : '▾';
          });

          // Objectives Submenu
          var objectivesItem = document.createElement('div');
          objectivesItem.className = 'admin-nav-subitem';
          objectivesItem.style.display = 'flex';
          objectivesItem.style.alignItems = 'center';
          objectivesItem.style.justifyContent = 'space-between';
          objectivesItem.style.cursor = 'pointer';

          var objectivesLink = document.createElement('a');
          objectivesLink.href = basePath + '/projects/' + projectId + '?tab=objectives';
          objectivesLink.textContent = isMember ? '🎯 Objectives' : '🎯 Objectives & KR';
          objectivesLink.style.color = 'inherit';
          objectivesLink.style.textDecoration = 'none';
          objectivesLink.style.flex = '1';

          var objChevron = document.createElement('span');
          objChevron.className = 'chevron';
          var isObjectivesPage = isCurrentProject && window.location.search.includes('tab=objectives');
          objChevron.textContent = isObjectivesPage ? '▾' : '▸';
          objChevron.style.padding = '0 8px';

          objectivesItem.appendChild(objectivesLink);
          objectivesItem.appendChild(objChevron);

          var objectivesSubMenu = document.createElement('div');
          objectivesSubMenu.className = 'admin-nav-submenu objectives-submenu';
          objectivesSubMenu.style.marginLeft = '12px';
          objectivesSubMenu.style.display = isObjectivesPage ? 'block' : 'none';

          if (isMember) {
            objectivesSubMenu.innerHTML =
              '<a href="' + basePath + '/projects/' + projectId + '?tab=objectives" class="admin-nav-subitem" style="font-size: 11px; padding-left: 20px;">📊 View Progress</a>';
          } else {
            objectivesSubMenu.innerHTML =
              '<a href="' + basePath + '/projects/' + projectId + '?tab=create-objective" class="admin-nav-subitem" style="font-size: 11px; padding-left: 20px;">➕ Create Objective</a>' +
              '<a href="' + basePath + '/projects/' + projectId + '?tab=objectives" class="admin-nav-subitem" style="font-size: 11px; padding-left: 20px;">📊 Manage Key Results</a>';
          }

          objChevron.addEventListener('click', function (e) {
            e.preventDefault(); e.stopPropagation();
            var isOpen = objectivesSubMenu.style.display === 'block';
            objectivesSubMenu.style.display = isOpen ? 'none' : 'block';
            objChevron.textContent = isOpen ? '▸' : '▾';
          });

          objectivesItem.addEventListener('click', function (e) {
            if (e.target === objectivesLink) return;
            e.preventDefault(); e.stopPropagation();
            var isOpen = objectivesSubMenu.style.display === 'block';
            objectivesSubMenu.style.display = isOpen ? 'none' : 'block';
            objChevron.textContent = isOpen ? '▸' : '▾';
          });

          sub.appendChild(meetingOverviewsItem);
          sub.appendChild(meetingSubMenu);
          sub.appendChild(objectivesItem);
          sub.appendChild(objectivesSubMenu);

          if (!isMember) {
            var membersLink = document.createElement('a');
            membersLink.href = basePath + '/projects/' + projectId + '?tab=members';
            membersLink.className = 'admin-nav-subitem';
            membersLink.textContent = '👥 Members';
            sub.appendChild(membersLink);
          }

          item.onclick = function (e) {
            e.preventDefault(); e.stopPropagation();
            var opened = sub.classList.contains('open');
            sub.classList.toggle('open', !opened);
            item.classList.toggle('open', !opened);
            item.querySelector('.chevron').textContent = opened ? '▸' : '▾';
          };

          submenu.appendChild(item);
          submenu.appendChild(sub);
        });
        highlightActiveSubitem('.admin-nav-subitem');
      }
      submenu.dataset.loaded = 'true';
    }

    // Initial load if on project page
    if (isProjectPage || window.location.pathname.endsWith('/projects')) loadProjects();
  });
}
