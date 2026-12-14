import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Plus, Trash2, Upload, Search, ExternalLink } from 'lucide-react';
import type { ActivityItem, JobRole, LearningResource } from '../types';
import { api, isSafeHttpUrl } from '../services/api';

interface AdminPageProps {
  roles: JobRole[];
  onRolesChanged: () => Promise<void>;
}

export function AdminPage({ roles, onRolesChanged }: AdminPageProps) {
  const [tab, setTab] = useState<'analytics' | 'students' | 'roles' | 'resources'>('analytics');
  const [analytics, setAnalytics] = useState<{
    totals: {
      totalStudents: number;
      registeredUsers: number;
      jobRoles: number;
      learningResources: number;
    };
    topRecommendedCareers: Array<{ jobTitle: string; count: number }>;
    educationDistribution: Array<{ education: string; count: number }>;
    topSkillsInCohort: Array<{ skill: string; count: number }>;
    recentActivity: ActivityItem[];
  } | null>(null);

  const [students, setStudents] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
      education: string;
      college: string;
      graduationYear: number;
      skillCount: number;
      topSkills: string[];
      interests: string[];
      isDatasetSeed: boolean;
    }>
  >([]);
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [studentQuery, setStudentQuery] = useState('');
  const [resourceQuery, setResourceQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Role form state
  const [roleForm, setRoleForm] = useState({
    roleId: '',
    jobTitle: '',
    description: '',
    requiredSkills: '',
    preferredSkills: '',
    educationRequirements: 'B.Tech CSE;B.Tech IT;Any Engineering',
    experienceLevel: 'Entry-to-Mid',
  });

  // Resource form state
  const [resForm, setResForm] = useState({
    resourceId: '',
    skill: '',
    resourceName: '',
    description: '',
    difficultyLevel: 'Beginner',
    resourceType: 'Course',
    duration: '3 weeks',
    resourceUrl: '',
  });

  const loadAdminData = async () => {
    try {
      const [an, st, rs] = await Promise.all([
        api.adminGetAnalytics(),
        api.adminGetStudents(),
        api.getResources(),
      ]);
      setAnalytics(an);
      setStudents(st.students);
      setResources(rs.resources);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load admin analytics.');
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    try {
      const saved = await api.adminSaveJobRole({
        roleId: roleForm.roleId.trim() || `ROLE-${String(roles.length + 1).padStart(3, '0')}`,
        jobTitle: roleForm.jobTitle.trim(),
        description: roleForm.description.trim(),
        requiredSkills: roleForm.requiredSkills
          .split(/[,;]/)
          .map((s) => s.trim())
          .filter(Boolean),
        preferredSkills: roleForm.preferredSkills
          .split(/[,;]/)
          .map((s) => s.trim())
          .filter(Boolean),
        educationRequirements: roleForm.educationRequirements
          .split(/[,;]/)
          .map((s) => s.trim())
          .filter(Boolean),
        experienceLevel: roleForm.experienceLevel,
      });
      setStatusMsg(`Saved job role ${saved.role.roleId} (${saved.role.jobTitle}).`);
      setRoleForm({
        roleId: '',
        jobTitle: '',
        description: '',
        requiredSkills: '',
        preferredSkills: '',
        educationRequirements: 'B.Tech CSE;B.Tech IT;Any Engineering',
        experienceLevel: 'Entry-to-Mid',
      });
      await onRolesChanged();
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save job role.');
    }
  };

  const handleEditRole = (role: JobRole) => {
    setRoleForm({
      roleId: role.roleId,
      jobTitle: role.jobTitle,
      description: role.description,
      requiredSkills: role.requiredSkills.join(', '),
      preferredSkills: role.preferredSkills.join(', '),
      educationRequirements: role.educationRequirements.join(', '),
      experienceLevel: role.experienceLevel,
    });
  };

  const handleDeleteRole = async (roleId: string) => {
    setStatusMsg('');
    setErrorMsg('');
    try {
      await api.adminDeleteJobRole(roleId);
      setStatusMsg(`Deleted job role ${roleId}.`);
      await onRolesChanged();
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete job role.');
    }
  };

  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    if (!isSafeHttpUrl(resForm.resourceUrl.trim())) {
      setErrorMsg('Please enter a valid http:// or https:// resource URL.');
      return;
    }
    try {
      const saved = await api.adminSaveResource({
        resourceId: resForm.resourceId.trim() || `RES-${String(resources.length + 1).padStart(3, '0')}`,
        skill: resForm.skill.trim(),
        resourceName: resForm.resourceName.trim(),
        description: resForm.description.trim(),
        difficultyLevel: resForm.difficultyLevel,
        resourceType: resForm.resourceType,
        duration: resForm.duration,
        resourceUrl: resForm.resourceUrl.trim(),
      });
      setStatusMsg(`Saved learning resource ${saved.resource.resourceId}.`);
      setResForm({
        resourceId: '',
        skill: '',
        resourceName: '',
        description: '',
        difficultyLevel: 'Beginner',
        resourceType: 'Course',
        duration: '3 weeks',
        resourceUrl: '',
      });
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save learning resource.');
    }
  };

  const handleCsvUpload = async (
    datasetType: 'job_roles' | 'learning_resources',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const text = await file.text();
      const res = await api.adminUploadCsv(datasetType, text);
      setStatusMsg(`Imported ${res.imported} records into ${res.datasetType}.`);
      await onRolesChanged();
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'CSV import failed. Check column headers.');
    } finally {
      e.target.value = '';
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(studentQuery.toLowerCase()) ||
      s.education.toLowerCase().includes(studentQuery.toLowerCase()) ||
      s.topSkills.some((sk) => sk.toLowerCase().includes(studentQuery.toLowerCase()))
  );

  const filteredResources = resources.filter(
    (r) =>
      r.skill.toLowerCase().includes(resourceQuery.toLowerCase()) ||
      r.resourceName.toLowerCase().includes(resourceQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header & Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            CareerIQ Admin Console
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Monitor cohort analytics, student profiles, career blueprints, and learning datasets.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0C1220] border border-slate-800 overflow-x-auto">
          {[
            { id: 'analytics' as const, label: 'Analytics' },
            { id: 'students' as const, label: `Students (${students.length})` },
            { id: 'roles' as const, label: `Job Roles (${roles.length})` },
            { id: 'resources' as const, label: `Resources (${resources.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                tab === item.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-sm text-emerald-300">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-300"
        >
          {errorMsg}
        </div>
      )}

      {/* Analytics Tab */}
      {tab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { label: 'Total Student Profiles', val: analytics.totals.totalStudents },
              { label: 'Registered Accounts', val: analytics.totals.registeredUsers },
              { label: 'Configured Job Roles', val: analytics.totals.jobRoles },
              { label: 'Learning Resources', val: analytics.totals.learningResources },
            ].map((stat) => (
              <div key={stat.label} className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
                <div className="text-xs text-slate-400">{stat.label}</div>
                <div className="font-mono tabular-nums text-3xl font-bold text-white mt-2">
                  {stat.val}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-xl border border-slate-800/80 bg-[#0C1220]">
              <h3 className="font-display text-base font-semibold text-white mb-4">
                Top Recommended Careers Across Cohort
              </h3>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.topRecommendedCareers}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis
                      dataKey="jobTitle"
                      type="category"
                      width={130}
                      tick={{ fill: '#CBD5E1', fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A101D',
                        borderColor: '#334155',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" fill="#6366F1" radius={[0, 4, 4, 0]} maxBarSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-5">
              <div>
                <h3 className="font-display text-base font-semibold text-white mb-3">
                  Education Distribution
                </h3>
                <div className="space-y-2">
                  {analytics.educationDistribution.map((e) => (
                    <div key={e.education} className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">{e.education}</span>
                      <span className="font-mono tabular-nums text-indigo-300">{e.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <h3 className="font-display text-sm font-semibold text-white mb-2.5">
                  Recent Platform Activity
                </h3>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {analytics.recentActivity.map((act) => (
                    <div key={act.id} className="text-xs flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-slate-200 font-medium">{act.action}</span>
                        <div className="text-slate-500 truncate">{act.details}</div>
                      </div>
                      <span className="font-mono text-[10px] text-slate-600 shrink-0">
                        {act.createdAt.slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Students Tab */}
      {tab === 'students' && (
        <div className="rounded-xl border border-slate-800/80 bg-[#0C1220] overflow-hidden">
          <div className="p-4 border-b border-slate-800/80 flex items-center justify-between gap-4">
            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Search by name, degree, or skill..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <span className="text-xs text-slate-400 font-mono tabular-nums shrink-0">
              Showing {filteredStudents.length} profiles
            </span>
          </div>

          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#090E1B] text-slate-400 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Education</th>
                  <th className="px-4 py-3 font-medium text-right">Skills</th>
                  <th className="px-4 py-3 font-medium">Top Skills</th>
                  <th className="px-4 py-3 font-medium">Interests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/25">
                    <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{s.id}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">{s.name}</div>
                      <div className="text-slate-500">{s.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{s.education}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-indigo-300">
                      {s.skillCount}
                    </td>
                    <td className="px-4 py-3 text-slate-300 max-w-xs truncate">
                      {s.topSkills.join(' · ') || 'None'}
                    </td>
                    <td className="px-4 py-3 text-slate-400 max-w-xs truncate">
                      {s.interests.join(' · ') || 'Unspecified'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manage Job Roles Tab */}
      {tab === 'roles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveRole}
            className="lg:col-span-5 p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-4 self-start"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                {roleForm.roleId ? `Edit ${roleForm.roleId}` : 'Add New Job Role'}
              </h3>
              <label className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Import CSV</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => handleCsvUpload('job_roles', e)}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={roleForm.roleId}
                onChange={(e) => setRoleForm({ ...roleForm, roleId: e.target.value })}
                placeholder="Role ID (auto if blank)"
                className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
              />
              <input
                type="text"
                value={roleForm.experienceLevel}
                onChange={(e) => setRoleForm({ ...roleForm, experienceLevel: e.target.value })}
                placeholder="Experience Level"
                className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
              />
            </div>

            <input
              type="text"
              required
              value={roleForm.jobTitle}
              onChange={(e) => setRoleForm({ ...roleForm, jobTitle: e.target.value })}
              placeholder="Job Title (e.g. Data Engineer)"
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
            />

            <textarea
              rows={2}
              required
              value={roleForm.description}
              onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
              placeholder="Role summary"
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
            />

            <input
              type="text"
              required
              value={roleForm.requiredSkills}
              onChange={(e) => setRoleForm({ ...roleForm, requiredSkills: e.target.value })}
              placeholder="Required skills (comma separated, e.g. Python, SQL, Spark)"
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
            />

            <input
              type="text"
              value={roleForm.preferredSkills}
              onChange={(e) => setRoleForm({ ...roleForm, preferredSkills: e.target.value })}
              placeholder="Preferred skills (comma separated)"
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
            />

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Job Role</span>
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl border border-slate-800/80 bg-[#0C1220] divide-y divide-slate-800/70 max-h-[560px] overflow-y-auto">
            {roles.map((role) => (
              <div key={role.roleId} className="p-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">{role.roleId}</span>
                    <span className="text-sm font-semibold text-white">{role.jobTitle}</span>
                  </div>
                  <div className="text-xs text-indigo-300 mt-1">
                    Required: {role.requiredSkills.join(' · ')}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Preferred: {role.preferredSkills.join(' · ')}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEditRole(role)}
                    className="px-2.5 py-1 rounded border border-slate-700 text-xs text-slate-300 hover:text-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRole(role.roleId)}
                    aria-label={`Delete ${role.jobTitle}`}
                    className="p-1.5 text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manage Resources Tab */}
      {tab === 'resources' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveResource}
            className="lg:col-span-4 p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-3.5 self-start"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Add Learning Resource
              </h3>
              <label className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Import CSV</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => handleCsvUpload('learning_resources', e)}
                  className="sr-only"
                />
              </label>
            </div>

            <input
              type="text"
              required
              value={resForm.skill}
              onChange={(e) => setResForm({ ...resForm, skill: e.target.value })}
              placeholder="Target Skill (e.g. Python)"
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
            />
            <input
              type="text"
              required
              value={resForm.resourceName}
              onChange={(e) => setResForm({ ...resForm, resourceName: e.target.value })}
              placeholder="Course or Documentation Name"
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
            />
            <input
              type="url"
              required
              value={resForm.resourceUrl}
              onChange={(e) => setResForm({ ...resForm, resourceUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={resForm.difficultyLevel}
                onChange={(e) => setResForm({ ...resForm, difficultyLevel: e.target.value })}
                className="px-2.5 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
              <input
                type="text"
                value={resForm.duration}
                onChange={(e) => setResForm({ ...resForm, duration: e.target.value })}
                placeholder="Duration (e.g. 4 weeks)"
                className="px-2.5 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              Save Resource
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl border border-slate-800/80 bg-[#0C1220] overflow-hidden">
            <div className="p-4 border-b border-slate-800/80 flex items-center justify-between gap-4">
              <input
                type="text"
                value={resourceQuery}
                onChange={(e) => setResourceQuery(e.target.value)}
                placeholder="Filter resources by skill or title..."
                className="w-full max-w-sm px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
              />
              <span className="font-mono tabular-nums text-xs text-slate-400">
                {filteredResources.length} resources
              </span>
            </div>
            <div className="divide-y divide-slate-800/70 max-h-[520px] overflow-y-auto">
              {filteredResources.map((r) => (
                <div key={r.resourceId} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-white truncate">
                      {r.skill} · {r.resourceName}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {r.difficultyLevel} · {r.resourceType} · {r.duration}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isSafeHttpUrl(r.resourceUrl) && (
                      <a
                        href={r.resourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-slate-400 hover:text-indigo-400"
                        aria-label={`Open ${r.resourceName}`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await api.adminDeleteResource(r.resourceId);
                        await loadAdminData();
                      }}
                      className="p-1.5 text-slate-500 hover:text-red-400"
                      aria-label={`Delete ${r.resourceName}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
