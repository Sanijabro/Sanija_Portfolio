const body = document.body;
const canvas = document.getElementById('particle-canvas');
const loaderScreen = document.getElementById('loader-screen');
const ctx = canvas.getContext('2d');
const commentInput = document.getElementById('comment-input');
const postBtn = document.getElementById('post-btn');
const commentFeed = document.getElementById('comment-feed');
const commentCount = document.getElementById('comment-count');
const typingIndicator = document.getElementById('typing-indicator');
const revealItems = document.querySelectorAll('.panel, .glass, .stat-card, .skill-card, .project-card, .about-card, .timeline-card, .contact-form, .social-card');
const projectTrack = document.querySelector('.project-track');
const heroContent = document.querySelector('.hero-content');
const heroStats = document.querySelector('.hero-stats');
const welcomeModal = document.getElementById('welcome-modal');
const visitorCount = document.getElementById('visitor-count');
const STORAGE_KEY = 'nova-comments-v1';
const PROJECTS_KEY = 'nova-projects-v1';
const PROJECTS_META_KEY = 'nova-projects-updated-at';
const PROJECTS_CHANNEL = 'nova-projects-channel';
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const projectsChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(PROJECTS_CHANNEL) : null;

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let particles = [];
let comments = [];
let projects = [];
let revealObserver = null;
let parallaxFrame = null;
let particleFrame = null;
let lastProjectsSnapshot = '';

function resizeCanvas() {
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}

function createParticles() {
  const count = prefersReducedMotion ? 0 : Math.min(48, Math.floor(window.innerWidth / 24));
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    size: Math.random() * 2 + 1,
    speed: Math.random() * 0.5 + 0.15,
    hue: Math.random() > 0.5 ? 330 : 150,
  }));
}

function stopParticleLoop() {
  if (particleFrame) {
    cancelAnimationFrame(particleFrame);
    particleFrame = null;
  }
}

function drawParticles() {
  if (prefersReducedMotion) {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    return;
  }

  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  particles.forEach((p) => {
    p.y -= p.speed;
    if (p.y < -8) p.y = window.innerHeight + 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${p.hue}, 100%, 60%, 0.7)`;
    ctx.fill();
  });
  particleFrame = requestAnimationFrame(drawParticles);
}

function updateCursor(e) {
  mouseX = e.clientX;
  mouseY = e.clientY;

  if (!parallaxFrame) {
    parallaxFrame = requestAnimationFrame(updateHeroParallax);
  }
}

function updateHeroParallax() {
  parallaxFrame = null;
  const offsetX = (mouseX / window.innerWidth - 0.5) * 10;
  const offsetY = (mouseY / window.innerHeight - 0.5) * 8;

  if (heroContent) {
    heroContent.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0)`;
  }

  if (heroStats) {
    heroStats.style.transform = `translate3d(${offsetX * 0.6}px, ${offsetY * 0.6}px, 0)`;
  }
}

function handleCursorHover() {
  body.classList.add('cursor-hover');
}

function handleCursorLeave() {
  body.classList.remove('cursor-hover');
}

function attachHoverEffects() {
  document.querySelectorAll('a, button, .project-card, .skill-card, .stat-card, input, textarea').forEach((el) => {
    el.addEventListener('mouseenter', () => body.classList.add('hovered'));
    el.addEventListener('mouseleave', () => body.classList.remove('hovered'));
  });
}

function showWelcomeMessage() {
  if (!welcomeModal) return;
  welcomeModal.style.display = 'block';
}

function updateVisitorCount() {
  if (!visitorCount) return;

  let count = Number(localStorage.getItem('portfolio-visitor-count') || 0);
  count += 1;
  localStorage.setItem('portfolio-visitor-count', count.toString());
  visitorCount.textContent = count.toString();
}

function revealOnScroll() {
  if (!('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('visible'));
    return;
  }

  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.16 });

  revealItems.forEach((item) => revealObserver.observe(item));
}

function saveComments() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
}

function renderComments() {
  commentFeed.innerHTML = '';
  comments.forEach((comment) => {
    const bubble = document.createElement('div');
    bubble.className = `comment-bubble ${comment.fromSelf ? 'self' : ''}`;
    bubble.innerHTML = `
      <div class="comment-top">
        <div class="avatar">${comment.fromSelf ? 'ME' : 'N'}</div>
        <strong>${comment.fromSelf ? 'You' : 'Visitor'}</strong>
      </div>
      <p>${comment.text}</p>
    `;
    commentFeed.appendChild(bubble);
    requestAnimationFrame(() => bubble.classList.add('visible'));
  });
  commentFeed.scrollTop = commentFeed.scrollHeight;
  commentCount.textContent = `${comments.length} thoughts streaming`;
}

function addComment(text, fromSelf = false) {
  const entry = { text, fromSelf };
  comments.push(entry);
  saveComments();
  renderComments();
}

function createSparkBurst(x, y) {
  for (let i = 0; i < 8; i += 1) {
    const spark = document.createElement('span');
    spark.className = 'spark';
    const angle = (Math.PI * 2 * i) / 8;
    const distance = 18 + Math.random() * 24;
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.setProperty('--tx', `${Math.cos(angle) * distance}px`);
    spark.style.setProperty('--ty', `${Math.sin(angle) * distance}px`);
    spark.style.background = Math.random() > 0.5 ? 'var(--green)' : 'var(--red)';
    document.body.appendChild(spark);
    setTimeout(() => spark.remove(), 700);
  }
}

postBtn.addEventListener('click', () => {
  const value = commentInput.value.trim();
  if (!value) return;
  const rect = postBtn.getBoundingClientRect();
  createSparkBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  setTimeout(() => {
    addComment(value, true);
    commentInput.value = '';
  }, 180);
});

commentInput.addEventListener('focus', () => {
  typingIndicator.style.display = 'inline-flex';
});

commentInput.addEventListener('blur', () => {
  typingIndicator.style.display = 'none';
});

if (projectTrack) {
  projectTrack.addEventListener('click', (event) => {
    const card = event.target.closest('.project-card');
    if (!card) return;
    projectTrack.querySelectorAll('.project-card').forEach((item) => item.classList.remove('active'));
    card.classList.add('active');
  });
}

window.addEventListener('mousemove', updateCursor);
window.addEventListener('resize', () => {
  resizeCanvas();
  createParticles();
});
window.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopParticleLoop();
  } else if (!prefersReducedMotion) {
    drawParticles();
  }
});

window.addEventListener('scroll', () => {
  document.querySelectorAll('.panel').forEach((panel) => {
    const rect = panel.getBoundingClientRect();
    if (rect.top < 280) {
      panel.style.transform = 'translateY(-4px)';
    }
  });
});

window.addEventListener('storage', (event) => {
  if (event.key === PROJECTS_KEY || event.key === PROJECTS_META_KEY) {
    loadProjects();
  }
});

window.addEventListener('projects-updated', () => {
  loadProjects();
});

window.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'projects-updated') {
    loadProjects();
  }
});

if (projectsChannel) {
  projectsChannel.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'projects-updated') {
      loadProjects();
    }
  });
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    loadProjects();
  }
});

window.addEventListener('focus', () => {
  loadProjects();
});

function loadProjects() {
  const saved = localStorage.getItem(PROJECTS_KEY);
  const snapshot = saved || '';

  if (snapshot !== lastProjectsSnapshot) {
    lastProjectsSnapshot = snapshot;

    if (!saved) {
      projects = [
        { title: 'Neon Commerce', description: 'Immersive product launch experience with liquid transitions.', previewClass: 'preview-a' },
        { title: 'Pulse Studio', description: 'Editorial landing page with kinetic typography and glow.', previewClass: 'preview-b' },
        { title: 'Orbit Journal', description: 'Minimal blog UI with dynamic storytelling and smooth navigation.', previewClass: 'preview-c' }
      ];
    } else {
      try {
        projects = JSON.parse(saved);
      } catch (error) {
        projects = [];
      }
    }

    renderProjects();
  }
}

function renderProjects() {
  if (!projectTrack) return;

  projectTrack.querySelectorAll('.project-card, .empty-state').forEach((el) => el.remove());

  const syncStatus = document.getElementById('project-sync-status');
  const updatedAt = localStorage.getItem(PROJECTS_META_KEY);
  if (syncStatus) {
    const stampText = updatedAt ? ` • updated ${new Date(Number(updatedAt)).toLocaleTimeString()}` : '';
    syncStatus.textContent = projects.length ? `Live sync ready • ${projects.length} projects active${stampText}` : 'Live sync ready • no projects yet';
  }

  if (!projects.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No projects yet. Add one from the admin panel.';
    projectTrack.appendChild(empty);
    return;
  }

  projects.forEach((project) => {
    const card = document.createElement('article');
    card.className = 'project-card glass';
    card.classList.add('visible');

    const preview = document.createElement('div');
    preview.className = `project-preview ${project.previewClass || 'preview-a'}`;
    if (project.imageUrl) {
      preview.style.background = `linear-gradient(135deg, rgba(255,46,99,0.6), rgba(0,255,157,0.35)), url('${project.imageUrl}') center/cover`;
    }

    const title = document.createElement('h3');
    title.textContent = project.title;

    const description = document.createElement('p');
    description.textContent = project.description;

    card.appendChild(preview);
    card.appendChild(title);
    card.appendChild(description);
    projectTrack.appendChild(card);

    if (revealObserver) {
      revealObserver.observe(card);
    }
  });
}

function loadComments() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    comments = [
      { text: 'The future looks bright and neon.', fromSelf: false },
      { text: 'Love the cinematic mood and motion.', fromSelf: false }
    ];
  } else {
    try {
      comments = JSON.parse(saved);
    } catch (error) {
      comments = [];
    }
  }
  renderComments();
}

resizeCanvas();
createParticles();
attachHoverEffects();
if (!prefersReducedMotion) {
  drawParticles();
}
revealOnScroll();
updateHeroParallax();
loadProjects();
loadComments();
showWelcomeMessage();
updateVisitorCount();

setInterval(() => {
  if (visitorCount) {
    const count = Number(localStorage.getItem('portfolio-visitor-count') || 0);
    visitorCount.textContent = count.toString();
  }
}, 2000);

setInterval(() => {
  loadProjects();
}, 1200);

setTimeout(() => {
  loaderScreen.classList.add('hidden');
}, 1500);
