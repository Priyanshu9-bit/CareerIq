export function buildOpenApiSpec() {
  return {
    openapi: '3.0.3',
    info: {
      title: 'CareerIQ — AI Student Skill & Career Intelligence API',
      version: '1.0.0',
      description:
        'Explainable AI skill extraction, TF-IDF + weighted career recommendation, 3-state skill gap analysis, personalized learning roadmap, what-if simulator, and admin dataset APIs.',
    },
    servers: [{ url: '/api', description: 'CareerIQ REST API' }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'Firebase ID Token',
        },
      },
    },
    paths: {
      '/auth/me': {
        get: {
          tags: ['Authentication'],
          summary: 'Verify Firebase ID token and retrieve or initialize authenticated user profile',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Authenticated user and hydrated profile returned' } },
        },
      },
      '/profile': {
        get: {
          tags: ['Profile'],
          summary: 'Retrieve current authenticated student profile',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Structured student profile' } },
        },
        post: {
          tags: ['Profile'],
          summary: 'Create or replace student profile',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Saved student profile' } },
        },
        put: {
          tags: ['Profile'],
          summary: 'Update existing student profile',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Updated student profile' } },
        },
      },
      '/ai/extract-skills': {
        post: {
          tags: ['AI Analysis'],
          summary: 'Extract verified skills, education, projects, and interests from text or PDF resume',
          responses: { '200': { description: 'Structured extraction result without fabricated skills' } },
        },
      },
      '/ai/analyze-career': {
        post: {
          tags: ['AI Analysis'],
          summary: 'Run explainable career recommendation engine with configurable weights',
          responses: { '200': { description: 'Top 5 and full ranked career recommendations' } },
        },
      },
      '/ai/skill-gap': {
        post: {
          tags: ['AI Analysis'],
          summary: 'Compute 3-state skill gap analysis (Demonstrated / Improvement Needed / Insufficient Information)',
          responses: { '200': { description: 'Categorized skill gap breakdown and readiness score' } },
        },
      },
      '/ai/learning-roadmap': {
        post: {
          tags: ['AI Analysis'],
          summary: 'Generate prerequisite-aware week-by-week learning roadmap from learning_resources.csv',
          responses: { '200': { description: 'Phased roadmap with real courses and practical projects' } },
        },
      },
      '/ai/career-simulation': {
        post: {
          tags: ['AI Analysis'],
          summary: 'Run hypothetical What-If Career Simulator with added or upgraded skills',
          responses: { '200': { description: 'Original vs simulated compatibility scores and deltas' } },
        },
      },
      '/careers': {
        get: {
          tags: ['Careers'],
          summary: 'List all 20+ career job roles and requirements',
          responses: { '200': { description: 'Array of job roles' } },
        },
      },
      '/careers/recommendations': {
        get: {
          tags: ['Careers'],
          summary: 'Get Top 5 personalized career recommendations for logged-in student',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Top 5 explainable recommendations' } },
        },
      },
      '/careers/compare': {
        post: {
          tags: ['Careers'],
          summary: 'Compare 2 to 3 career options side-by-side against student profile',
          responses: { '200': { description: 'Structured career comparison payload' } },
        },
      },
      '/chat': {
        post: {
          tags: ['AI Career Assistant'],
          summary: 'Ask contextual career questions grounded in profile, roles, and learning resources',
          responses: { '200': { description: 'AI assistant response with referenced roles' } },
        },
      },
      '/resources': {
        get: {
          tags: ['Learning Resources'],
          summary: 'List all curated learning resources',
          responses: { '200': { description: 'Array of learning resources' } },
        },
      },
      '/resources/{skill}': {
        get: {
          tags: ['Learning Resources'],
          summary: 'Filter learning resources by skill name',
          responses: { '200': { description: 'Matching resources for the skill' } },
        },
      },
      '/admin/students': {
        get: {
          tags: ['Admin'],
          summary: 'List registered and dataset student profiles (Admin only)',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Student directory summary' } },
        },
      },
      '/admin/jobs': {
        post: {
          tags: ['Admin'],
          summary: 'Create or update a job role and its required/preferred skills (Admin only)',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Saved job role' } },
        },
      },
      '/admin/resources': {
        post: {
          tags: ['Admin'],
          summary: 'Create or update a learning resource (Admin only)',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Saved learning resource' } },
        },
      },
    },
  };
}

export function renderSwaggerHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CareerIQ API Documentation</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #070B14; color: #E2E8F0; margin: 0; padding: 32px; line-height: 1.6; }
    .container { max-width: 960px; margin: 0 auto; }
    h1 { font-size: 28px; margin-bottom: 6px; color: #F8FAFC; }
    p.sub { color: #94A3B8; margin-top: 0; margin-bottom: 28px; }
    .endpoint { border: 1px solid #1E293B; background: #0D1424; border-radius: 10px; padding: 16px 20px; margin-bottom: 12px; }
    .method { display: inline-block; font-family: monospace; font-weight: 700; font-size: 12px; padding: 3px 8px; border-radius: 6px; margin-right: 10px; }
    .GET { background: rgba(56,189,248,0.15); color: #38BDF8; }
    .POST { background: rgba(129,140,248,0.18); color: #A5B4FC; }
    .PUT { background: rgba(251,191,36,0.15); color: #FCD34D; }
    .DELETE { background: rgba(248,113,113,0.15); color: #FCA5A5; }
    .path { font-family: monospace; font-size: 14px; color: #F1F5F9; font-weight: 600; }
    .desc { color: #94A3B8; font-size: 14px; margin-top: 6px; }
    a { color: #818CF8; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <h1>CareerIQ REST API Reference (OpenAPI 3.0)</h1>
    <p class="sub">Machine-readable spec available at <a href="/api/openapi.json">/api/openapi.json</a> &middot; <a href="/">Return to CareerIQ App</a></p>
    <div id="spec-list">Loading endpoints...</div>
  </div>
  <script>
    fetch('/api/openapi.json').then(r => r.json()).then(spec => {
      const root = document.getElementById('spec-list');
      root.textContent = '';
      Object.entries(spec.paths).forEach(([path, methods]) => {
        Object.entries(methods).forEach(([method, meta]) => {
          const card = document.createElement('div');
          card.className = 'endpoint';
          const mSpan = document.createElement('span');
          mSpan.className = 'method ' + method.toUpperCase();
          mSpan.textContent = method.toUpperCase();
          const pSpan = document.createElement('span');
          pSpan.className = 'path';
          pSpan.textContent = '/api' + path;
          const dDiv = document.createElement('div');
          dDiv.className = 'desc';
          dDiv.textContent = (meta.tags ? '[' + meta.tags.join(', ') + '] ' : '') + (meta.summary || '');
          card.appendChild(mSpan);
          card.appendChild(pSpan);
          card.appendChild(dDiv);
          root.appendChild(card);
        });
      });
    });
  </script>
</body>
</html>`;
}
