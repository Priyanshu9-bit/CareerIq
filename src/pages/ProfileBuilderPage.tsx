import React, { useEffect, useState } from 'react';
import {
  FileText,
  Upload,
  Plus,
  Trash2,
  Check,
  Sparkles,
  Save,
  AlertCircle,
} from 'lucide-react';
import type {
  ProficiencyLevel,
  StudentProfile,
  StudentProject,
  StudentSkill,
} from '../types';
import { api } from '../services/api';

interface ProfileBuilderPageProps {
  profile: StudentProfile;
  onProfileSaved: (profile: StudentProfile, completion: number) => Promise<void>;
}

const SAMPLE_NL_BIO =
  'I am a B.Tech CSE student graduating in 2026. I know Python, SQL, HTML and CSS. I have experience in database management and basic Pandas. I developed a student management system using Python and SQL, and completed a Python certification. I want to become a data scientist.';

export function ProfileBuilderPage({ profile, onProfileSaved }: ProfileBuilderPageProps) {
  const [mode, setMode] = useState<'structured' | 'natural' | 'resume'>('structured');
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [taxonomySkills, setTaxonomySkills] = useState<
    Array<{ canonical: string; category: string }>
  >([]);

  // Structured input helpers
  const [newSkillName, setNewSkillName] = useState('Python');
  const [newSkillProf, setNewSkillProf] = useState<ProficiencyLevel>('Intermediate');
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectTechs, setNewProjectTechs] = useState('');
  const [newCert, setNewCert] = useState('');
  const [newInterest, setNewInterest] = useState('');

  // NLP / Resume extraction staging (review before saving!)
  const [bioText, setBioText] = useState(profile.rawBio || SAMPLE_NL_BIO);
  const [extracting, setExtracting] = useState(false);
  const [extractedStage, setExtractedStage] = useState<{
    source: string;
    education: string;
    college: string;
    graduationYear: number | null;
    skills: StudentSkill[];
    softSkills: string[];
    projects: StudentProject[];
    certifications: string[];
    experience: string;
    interests: string[];
    extractionNotes: string[];
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  useEffect(() => {
    api
      .getTaxonomy()
      .then((res) => setTaxonomySkills(res.skills))
      .catch(() => {});
  }, []);

  const handleAddSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    const taxMatch = taxonomySkills.find(
      (t) => t.canonical.toLowerCase() === trimmed.toLowerCase()
    );
    const canonical = taxMatch ? taxMatch.canonical : trimmed;
    const category = taxMatch ? taxMatch.category : 'Technical';

    setDraft((prev) => {
      const filtered = prev.skills.filter(
        (s) => s.canonical.toLowerCase() !== canonical.toLowerCase()
      );
      return {
        ...prev,
        skills: [
          ...filtered,
          {
            name: canonical,
            canonical,
            category,
            proficiency: newSkillProf,
            evidence: 'Added via structured profile builder',
          },
        ],
      };
    });
  };

  const handleRemoveSkill = (canonical: string) => {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.canonical !== canonical),
    }));
  };

  const handleChangeSkillProf = (canonical: string, proficiency: ProficiencyLevel) => {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.canonical === canonical ? { ...s, proficiency } : s
      ),
    }));
  };

  const handleAddProject = () => {
    if (!newProjectTitle.trim()) {
      setFeedback({ type: 'error', text: 'Enter a project title before adding a project.' });
      return;
    }
    setFeedback(null);
    const techs = newProjectTechs
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    setDraft((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          title: newProjectTitle.trim(),
          description: newProjectDesc.trim() || newProjectTitle.trim(),
          technologies: techs,
          type: 'Academic',
        },
      ],
    }));
    setNewProjectTitle('');
    setNewProjectDesc('');
    setNewProjectTechs('');
  };

  const handleAddCert = () => {
    if (!newCert.trim()) {
      setFeedback({ type: 'error', text: 'Enter a certification name before adding.' });
      return;
    }
    setFeedback(null);
    setDraft((prev) => ({
      ...prev,
      certifications: [...prev.certifications, newCert.trim()],
    }));
    setNewCert('');
  };

  const handleAddInterest = () => {
    if (!newInterest.trim()) {
      setFeedback({ type: 'error', text: 'Enter a career interest before adding.' });
      return;
    }
    setFeedback(null);
    if (draft.interests.some((i) => i.toLowerCase() === newInterest.trim().toLowerCase())) return;
    setDraft((prev) => ({
      ...prev,
      interests: [...prev.interests, newInterest.trim()],
    }));
    setNewInterest('');
  };

  const handleRunNlExtraction = async () => {
    if (bioText.trim().length < 10) {
      setFeedback({
        type: 'error',
        text: 'Please write at least a short sentence describing your education, skills, or projects before extracting.',
      });
      return;
    }
    setFeedback(null);
    setExtracting(true);
    try {
      const res = await api.extractSkills({ text: bioText });
      setExtractedStage({
        source: res.source,
        ...res.extracted,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Extraction failed.',
      });
    } finally {
      setExtracting(false);
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setExtracting(true);
    try {
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);
      const res = await api.extractSkills({
        pdfBase64: base64,
        fileName: file.name,
      });
      setExtractedStage({
        source: res.source,
        ...res.extracted,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not parse resume file.',
      });
    } finally {
      setExtracting(false);
      e.target.value = '';
    }
  };

  const applyExtractedToDraft = () => {
    if (!extractedStage) return;
    setDraft((prev) => {
      const mergedSkills = [...prev.skills];
      for (const sk of extractedStage.skills) {
        const idx = mergedSkills.findIndex(
          (existing) => existing.canonical.toLowerCase() === sk.canonical.toLowerCase()
        );
        if (idx >= 0) mergedSkills[idx] = sk;
        else mergedSkills.push(sk);
      }

      const mergedProjects = [...prev.projects];
      for (const proj of extractedStage.projects) {
        if (!mergedProjects.some((p) => p.title.toLowerCase() === proj.title.toLowerCase())) {
          mergedProjects.push(proj);
        }
      }

      const mergedCerts = Array.from(
        new Set([...prev.certifications, ...extractedStage.certifications])
      );
      const mergedInterests = Array.from(
        new Set([...prev.interests, ...extractedStage.interests])
      );
      const mergedSoft = Array.from(
        new Set([...prev.softSkills, ...extractedStage.softSkills])
      );

      return {
        ...prev,
        education: extractedStage.education || prev.education,
        college: extractedStage.college || prev.college,
        graduationYear: extractedStage.graduationYear || prev.graduationYear,
        skills: mergedSkills,
        softSkills: mergedSoft,
        projects: mergedProjects,
        certifications: mergedCerts,
        experience: extractedStage.experience || prev.experience,
        interests: mergedInterests,
        rawBio: bioText,
      };
    });
    setExtractedStage(null);
    setMode('structured');
    setFeedback({
      type: 'success',
      text: 'Extracted profile data applied to your draft. Review and click "Save Profile & Recompute AI" to persist.',
    });
  };

  const handleSaveProfile = async () => {
    if (!draft.name.trim()) {
      setFeedback({ type: 'error', text: 'Full Name is required before saving your profile.' });
      return;
    }
    if (draft.graduationYear && (draft.graduationYear < 2015 || draft.graduationYear > 2035)) {
      setFeedback({ type: 'error', text: 'Graduation Year must be between 2015 and 2035.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.saveProfile(draft);
      await onProfileSaved(res.profile, res.completion);
      setFeedback({
        type: 'success',
        text: `Profile saved (${res.completion}% complete). Career recommendations updated.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Input Mode Segmented Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            Student Profile &amp; Skill Extraction
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Enter structured details, describe yourself in plain English, or upload a PDF resume.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0C1220] border border-slate-800">
            <button
              type="button"
              onClick={() => setMode('structured')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'structured'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Structured Form
            </button>
            <button
              type="button"
              onClick={() => setMode('natural')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'natural'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Natural Language
            </button>
            <button
              type="button"
              onClick={() => setMode('resume')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'resume'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              PDF Resume
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveProfile}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-lg border text-sm flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Natural Language Mode */}
      {mode === 'natural' && (
        <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Natural Language Profile Extractor
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Describe your degree, skills, projects, certifications, and career goals in normal English.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBioText(SAMPLE_NL_BIO)}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              Load Sample Description
            </button>
          </div>

          <textarea
            rows={5}
            value={bioText}
            onChange={(e) => setBioText(e.target.value)}
            placeholder="Example: I am a B.Tech CSE student. I know Python, SQL, HTML and CSS..."
            className="w-full p-4 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 leading-relaxed"
          />

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              Evidence-only NLP: unmentioned skills are never fabricated, and negated skills are excluded.
            </span>
            <button
              type="button"
              onClick={handleRunNlExtraction}
              disabled={extracting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{extracting ? 'Extracting...' : 'Extract & Review Skills'}</span>
            </button>
          </div>
        </div>
      )}

      {/* PDF Resume Mode */}
      {mode === 'resume' && (
        <div className="p-8 rounded-xl border border-dashed border-slate-700 bg-[#0C1220] text-center space-y-4">
          <Upload className="w-8 h-8 text-indigo-400 mx-auto" />
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Upload Resume (PDF or TXT)
            </h3>
            <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
              CareerIQ extracts text locally from PDF content streams and maps verified technical
              skills, projects, education, and certifications for your review.
            </p>
          </div>
          <div>
            <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium cursor-pointer transition-colors">
              <FileText className="w-4 h-4" />
              <span>{extracting ? 'Parsing Resume...' : 'Choose PDF or TXT File'}</span>
              <input
                type="file"
                accept=".pdf,.txt,.md"
                onChange={handleResumeUpload}
                className="sr-only"
                disabled={extracting}
              />
            </label>
          </div>
          <p className="text-xs text-slate-500">Max file size 5 MB · Review extracted items before saving</p>
        </div>
      )}

      {/* Staging Review Panel after NL or PDF Extraction */}
      {extractedStage && (
        <div className="p-6 rounded-xl border border-indigo-500/40 bg-[#0D1528] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Review Extracted Information Before Saving
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {extractedStage.extractionNotes.join(' ')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setExtractedStage(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-white"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={applyExtractedToDraft}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm &amp; Merge Into Profile</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-400">Education</div>
              <div className="text-white font-medium mt-0.5">
                {extractedStage.education || 'Not explicitly stated'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Career Interests</div>
              <div className="text-white font-medium mt-0.5">
                {extractedStage.interests.join(' · ') || 'None mentioned'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Certifications</div>
              <div className="text-white font-medium mt-0.5">
                {extractedStage.certifications.join(' · ') || 'None mentioned'}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-300 mb-2">
              Extracted Skills ({extractedStage.skills.length}) — Adjust or Remove Any Item
            </div>
            <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#070B14]">
              {extractedStage.skills.map((sk) => (
                <div
                  key={sk.canonical}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-white">{sk.canonical}</span>
                    <span className="text-xs text-slate-500 ml-2">· {sk.category}</span>
                    {sk.evidence && (
                      <div className="text-[11px] text-slate-400 truncate max-w-xl mt-0.5">
                        {sk.evidence}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={sk.proficiency}
                      onChange={(e) => {
                        const nextLvl = e.target.value as ProficiencyLevel;
                        setExtractedStage((prev) =>
                          prev
                            ? {
                                ...prev,
                                skills: prev.skills.map((item) =>
                                  item.canonical === sk.canonical
                                    ? { ...item, proficiency: nextLvl }
                                    : item
                                ),
                              }
                            : prev
                        );
                      }}
                      className="px-2.5 py-1 rounded bg-[#0C1220] border border-slate-700 text-xs text-slate-200"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setExtractedStage((prev) =>
                          prev
                            ? {
                                ...prev,
                                skills: prev.skills.filter((item) => item.canonical !== sk.canonical),
                              }
                            : prev
                        )
                      }
                      aria-label={`Remove ${sk.canonical}`}
                      className="p-1.5 text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {extractedStage.skills.length === 0 && (
                <div className="p-4 text-xs text-slate-400">
                  No verified skills detected in input text.
                </div>
              )}
            </div>
          </div>

          {extractedStage.projects.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2">
                Extracted Projects ({extractedStage.projects.length}) — Review or Remove
              </div>
              <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#070B14]">
                {extractedStage.projects.map((proj, pIdx) => (
                  <div
                    key={`${proj.title}-${pIdx}`}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-white truncate">{proj.title}</div>
                      {proj.technologies.length > 0 && (
                        <div className="text-[11px] text-indigo-400 mt-0.5">
                          {proj.technologies.join(' · ')}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExtractedStage((prev) =>
                          prev
                            ? {
                                ...prev,
                                projects: prev.projects.filter((_, idx) => idx !== pIdx),
                              }
                            : prev
                        )
                      }
                      aria-label={`Remove extracted project ${proj.title}`}
                      className="p-1.5 text-slate-500 hover:text-red-400 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Structured Profile Editor */}
      {mode === 'structured' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Personal Info & Interests */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-4">
              <h3 className="font-display text-base font-semibold text-white">
                Personal &amp; Academic Details
              </h3>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Education</label>
                  <input
                    type="text"
                    value={draft.education}
                    onChange={(e) => setDraft({ ...draft, education: e.target.value })}
                    placeholder="B.Tech CSE"
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Graduation Year</label>
                  <input
                    type="number"
                    value={draft.graduationYear}
                    onChange={(e) => setDraft({ ...draft, graduationYear: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">College / University</label>
                <input
                  type="text"
                  value={draft.college}
                  onChange={(e) => setDraft({ ...draft, college: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Internships / Experience</label>
                <textarea
                  rows={2}
                  value={draft.experience}
                  onChange={(e) => setDraft({ ...draft, experience: e.target.value })}
                  placeholder="e.g. Summer Data Lab Intern (6 weeks)"
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Career Interests & Certifications */}
            <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-5">
              <div>
                <h3 className="font-display text-base font-semibold text-white mb-3">
                  Career Interests
                </h3>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={newInterest}
                    onChange={(e) => setNewInterest(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddInterest())}
                    placeholder="e.g. Data Scientist, AI Engineer"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddInterest}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-1.5">
                  {draft.interests.map((interest) => (
                    <div
                      key={interest}
                      className="flex items-center justify-between text-sm text-slate-300 py-1 border-b border-slate-800/60"
                    >
                      <span>{interest}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            interests: prev.interests.filter((i) => i !== interest),
                          }))
                        }
                        className="text-xs text-slate-500 hover:text-red-400"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80">
                <h3 className="font-display text-base font-semibold text-white mb-3">
                  Certifications
                </h3>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={newCert}
                    onChange={(e) => setNewCert(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCert())}
                    placeholder="e.g. AWS Cloud Practitioner"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddCert}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-1.5">
                  {draft.certifications.map((cert) => (
                    <div
                      key={cert}
                      className="flex items-center justify-between text-sm text-slate-300 py-1 border-b border-slate-800/60"
                    >
                      <span className="truncate pr-2">{cert}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            certifications: prev.certifications.filter((c) => c !== cert),
                          }))
                        }
                        className="text-xs text-slate-500 hover:text-red-400 shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Skills Inventory & Projects */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-white">
                  Technical &amp; Soft Skills ({draft.skills.length})
                </h3>
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  className="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  {taxonomySkills.map((t) => (
                    <option key={t.canonical} value={t.canonical}>
                      {t.canonical} ({t.category})
                    </option>
                  ))}
                </select>
                <select
                  value={newSkillProf}
                  onChange={(e) => setNewSkillProf(e.target.value as ProficiencyLevel)}
                  className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Skill</span>
                </button>
              </div>

              <div className="divide-y divide-slate-800/70 border border-slate-800/80 rounded-lg bg-[#070B14] max-h-80 overflow-y-auto">
                {draft.skills.map((sk) => (
                  <div
                    key={sk.canonical}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-100">{sk.canonical}</span>
                      <span className="text-xs text-slate-500 ml-2">· {sk.category}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={sk.proficiency}
                        onChange={(e) =>
                          handleChangeSkillProf(sk.canonical, e.target.value as ProficiencyLevel)
                        }
                        className="px-2.5 py-1 rounded bg-[#0C1220] border border-slate-700 text-xs text-slate-200"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(sk.canonical)}
                        aria-label={`Remove ${sk.canonical}`}
                        className="p-1.5 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {draft.skills.length === 0 && (
                  <div className="p-6 text-center text-xs text-slate-500">
                    No skills added yet. Add skills above or switch to Natural Language / PDF Resume extraction.
                  </div>
                )}
              </div>
            </div>

            {/* Projects */}
            <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-4">
              <h3 className="font-display text-base font-semibold text-white">
                Academic &amp; Personal Projects ({draft.projects.length})
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  placeholder="Project title"
                  className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
                <input
                  type="text"
                  value={newProjectTechs}
                  onChange={(e) => setNewProjectTechs(e.target.value)}
                  placeholder="Technologies (comma separated, e.g. Python, SQL)"
                  className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Brief impact or implementation summary"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddProject}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium whitespace-nowrap"
                >
                  Add Project
                </button>
              </div>

              <div className="divide-y divide-slate-800/70">
                {draft.projects.map((proj, idx) => (
                  <div key={`${proj.title}-${idx}`} className="py-3 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white">{proj.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{proj.description}</div>
                      {proj.technologies.length > 0 && (
                        <div className="text-xs text-indigo-400 mt-1">
                          {proj.technologies.join(' · ')}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          projects: prev.projects.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs text-slate-500 hover:text-red-400 shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
