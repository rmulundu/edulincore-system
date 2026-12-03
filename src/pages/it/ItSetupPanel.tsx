import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, CheckSquare, Layers, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import {
  CBC_CAREER_PATHWAYS,
  CURRICULUM_PRESET_PACKS,
  CurriculumType,
  LOWER_PRIMARY_CBC_SUBJECTS,
  PRIMARY_OBC_SUBJECTS,
  SECONDARY_OBC_SUBJECTS,
  UPPER_PRIMARY_CBC_SUBJECTS,
  formatEducationStageLabel,
  inferEducationStage,
} from '../../lib/zambiaCurriculum.ts';
import { ClassCurriculumConfigItem } from '../../types/edulincore.ts';

interface ItSetupPanelProps {
  onChanged: () => void;
}

interface GradeRow {
  id: number;
  gradeName: string;
  curriculumType?: string;
  educationStage?: string | null;
}

interface SubjectRow {
  id: number;
  subjectName: string;
  shortName: string;
  curriculumType?: string;
  category?: string | null;
  levelBand?: string | null;
}

export function ItSetupPanel({ onChanged }: ItSetupPanelProps) {
  const { idToken } = useAuth();
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [classes, setClasses] = useState<Array<{ id: number; className: string }>>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [classConfigs, setClassConfigs] = useState<ClassCurriculumConfigItem[]>([]);

  // Standard CRUD inputs
  const [newGrade, setNewGrade] = useState('');
  const [newGradeCurr, setNewGradeCurr] = useState<CurriculumType>('CBC');
  const [newClass, setNewClass] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newShort, setNewShort] = useState('');
  const [newSubjectCurr, setNewSubjectCurr] = useState<'CBC' | 'OBC' | 'BOTH'>('BOTH');

  // Per-class Curriculum & Pathway assignment state
  const [cfgGradeLevel, setCfgGradeLevel] = useState('');
  const [cfgClassName, setCfgClassName] = useState('A');
  const [cfgCurriculum, setCfgCurriculum] = useState<CurriculumType>('CBC');
  const [cfgPathwayId, setCfgPathwayId] = useState<string>(CBC_CAREER_PATHWAYS[0].id);
  const [cfgSelectedSubjects, setCfgSelectedSubjects] = useState<string[]>(() =>
    CBC_CAREER_PATHWAYS[0].compulsorySubjects.map((s) => s.subjectName)
  );
  const [savingCfg, setSavingCfg] = useState(false);

  // Preset application state
  const [presetClassName, setPresetClassName] = useState('A');
  const [applyingPresetId, setApplyingPresetId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    try {
      const [g, c, s, cfg] = await Promise.all([
        apiRequest<{ grades: GradeRow[] }>('/api/it/setup/grades', { token: idToken }),
        apiRequest<{ classes: Array<{ id: number; className: string }> }>('/api/it/setup/classes', {
          token: idToken,
        }),
        apiRequest<{ subjects: SubjectRow[] }>('/api/it/setup/subjects', { token: idToken }),
        apiRequest<{ configs: ClassCurriculumConfigItem[] }>('/api/it/setup/class-curricula', {
          token: idToken,
        }),
      ]);
      const gList = g.grades || [];
      const cList = c.classes || [];
      setGrades(gList);
      setClasses(cList);
      setSubjects(s.subjects || []);
      setClassConfigs(cfg.configs || []);
      if (gList.length && !cfgGradeLevel) {
        setCfgGradeLevel(gList[0].gradeName);
      }
      if (cList.length && !cfgClassName) {
        setCfgClassName(cList[0].className);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load setup lists.');
    } finally {
      setLoading(false);
    }
  }, [idToken, cfgGradeLevel, cfgClassName]);

  useEffect(() => {
    load();
  }, [load]);

  const inferredStage = useMemo(
    () => inferEducationStage(cfgGradeLevel || 'Form 1', cfgCurriculum),
    [cfgGradeLevel, cfgCurriculum]
  );

  const isSecondaryCbc =
    cfgCurriculum === 'CBC' &&
    (inferredStage === 'cbc_olevel' || inferredStage === 'cbc_alevel');

  const activePathway = useMemo(
    () => CBC_CAREER_PATHWAYS.find((p) => p.id === cfgPathwayId) || CBC_CAREER_PATHWAYS[0],
    [cfgPathwayId]
  );

  // Sync recommended subject selection when stage/curriculum/pathway changes
  const applyRecommendedSelection = (
    nextCurr: CurriculumType,
    nextGrade: string,
    nextPathwayId: string
  ) => {
    const stage = inferEducationStage(nextGrade || 'Form 1', nextCurr);
    if (nextCurr === 'OBC') {
      if (stage === 'primary_obc') {
        setCfgSelectedSubjects(PRIMARY_OBC_SUBJECTS.map((s) => s.subjectName));
      } else {
        setCfgSelectedSubjects([
          'Mathematics',
          'English',
          'Civic Education',
          'Biology',
          'Chemistry',
          'Physics',
          'Geography',
        ]);
      }
      return;
    }
    if (stage === 'lower_primary_cbc' || stage === 'ece') {
      setCfgSelectedSubjects(LOWER_PRIMARY_CBC_SUBJECTS.map((s) => s.subjectName));
    } else if (stage === 'upper_primary_cbc') {
      setCfgSelectedSubjects(UPPER_PRIMARY_CBC_SUBJECTS.slice(0, 7).map((s) => s.subjectName));
    } else {
      const pw = CBC_CAREER_PATHWAYS.find((p) => p.id === nextPathwayId) || CBC_CAREER_PATHWAYS[0];
      const base = pw.compulsorySubjects.map((s) => s.subjectName);
      const firstElectives = pw.electiveGroups.map((grp) => grp.options[0]?.subjectName).filter(Boolean);
      setCfgSelectedSubjects(Array.from(new Set([...base, ...firstElectives])));
    }
  };

  const toggleCfgSubject = (subjectName: string) => {
    setCfgSelectedSubjects((prev) =>
      prev.includes(subjectName) ? prev.filter((x) => x !== subjectName) : [...prev, subjectName]
    );
  };

  const availableSubjectPoolForClass = useMemo(() => {
    if (cfgCurriculum === 'OBC') {
      return inferredStage === 'primary_obc' ? PRIMARY_OBC_SUBJECTS : SECONDARY_OBC_SUBJECTS;
    }
    if (inferredStage === 'lower_primary_cbc' || inferredStage === 'ece') {
      return LOWER_PRIMARY_CBC_SUBJECTS;
    }
    if (inferredStage === 'upper_primary_cbc') {
      return UPPER_PRIMARY_CBC_SUBJECTS;
    }
    return [];
  }, [cfgCurriculum, inferredStage]);

  const handleApplyPreset = async (presetId: string) => {
    setErr('');
    setMsg('');
    setApplyingPresetId(presetId);
    try {
      const res = await apiRequest<{
        message: string;
        gradesAdded: number;
        subjectsAdded: number;
      }>('/api/it/setup/apply-zambian-preset', {
        method: 'POST',
        token: idToken,
        body: {
          presetId,
          defaultClassName: presetClassName.trim() || 'A',
        },
      });
      setMsg(res.message || 'Zambian curriculum preset applied.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to apply curriculum preset.');
    } finally {
      setApplyingPresetId(null);
    }
  };

  const handleSaveClassCurriculum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfgGradeLevel.trim() || !cfgClassName.trim()) {
      setErr('Specify both Grade / Form Level and Class Stream.');
      return;
    }
    setErr('');
    setMsg('');
    setSavingCfg(true);
    try {
      const res = await apiRequest<{ message: string; subjectsAddedCount: number }>(
        '/api/it/setup/class-curricula',
        {
          method: 'POST',
          token: idToken,
          body: {
            gradeLevel: cfgGradeLevel.trim(),
            className: cfgClassName.trim(),
            curriculumType: cfgCurriculum,
            educationStage: inferredStage,
            cbcPathway: isSecondaryCbc ? activePathway.name : null,
            selectedSubjects: cfgSelectedSubjects,
          },
        }
      );
      setMsg(
        `${res.message}${res.subjectsAddedCount > 0 ? ` (${res.subjectsAddedCount} new subject(s) added automatically.)` : ''}`
      );
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save class curriculum configuration.');
    } finally {
      setSavingCfg(false);
    }
  };

  const addGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest('/api/it/setup/grades', {
        method: 'POST',
        token: idToken,
        body: { gradeName: newGrade, curriculumType: newGradeCurr },
      });
      setNewGrade('');
      setMsg('Grade / Form level added.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to add grade.');
    }
  };

  const addClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest('/api/it/setup/classes', {
        method: 'POST',
        token: idToken,
        body: { className: newClass },
      });
      setNewClass('');
      setMsg('Class stream added.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to add class.');
    }
  };

  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest('/api/it/setup/subjects', {
        method: 'POST',
        token: idToken,
        body: { subjectName: newSubject, shortName: newShort, curriculumType: newSubjectCurr },
      });
      setNewSubject('');
      setNewShort('');
      setMsg('Subject added.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to add subject.');
    }
  };

  const removeItem = async (key: string, path: string, label: string) => {
    setErr('');
    setMsg('');
    setDeletingKey(key);
    try {
      await apiRequest(path, { method: 'DELETE', token: idToken });
      setConfirmDeleteKey(null);
      setMsg(`${label} deleted.`);
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed.');
    } finally {
      setDeletingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-[#1e3a8a]">
          Zambian Curriculum &amp; School Academic Setup
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          Dual-Track National Curriculum Manager (OBC phasing out in 2028 + CBC Form 1–6 &amp;
          Primary Grades 1–6). Assign OBC or CBC Career Pathways independently per class.
        </p>
      </div>

      {err && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{err}</span>
          <button
            type="button"
            onClick={load}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
          {msg}
        </div>
      )}

      {/* 1. One-Click Zambian Ministry of Education Curriculum Presets */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
              <Sparkles className="w-4 h-4 text-[#1e3a8a]" />
              <span>Official Zambian Curriculum Quick-Load Presets</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Populate official Ministry of Education grade bands and subject lists in one click.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">Default Stream:</label>
            <input
              type="text"
              value={presetClassName}
              onChange={(e) => setPresetClassName(e.target.value)}
              placeholder="A"
              className="w-16 px-2.5 py-1 border border-slate-300 rounded-md text-xs text-center font-semibold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {CURRICULUM_PRESET_PACKS.map((pack) => (
            <div
              key={pack.id}
              className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/70 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-sm">{pack.label}</span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wide ${
                      pack.curriculumType === 'OBC' ? 'text-amber-700' : 'text-[#1e3a8a]'
                    }`}
                  >
                    {pack.curriculumType}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{pack.description}</p>
              </div>
              <button
                type="button"
                disabled={applyingPresetId === pack.id}
                onClick={() => handleApplyPreset(pack.id)}
                className="w-full py-1.5 rounded-md border border-[#1e3a8a] text-[#1e3a8a] hover:bg-[#1e3a8a] hover:text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {applyingPresetId === pack.id ? 'Applying Preset...' : `Load ${pack.label}`}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Per-Class Curriculum Track (OBC vs CBC) & CBC Career Pathway Configurator */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
        <div>
          <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
            <Layers className="w-4 h-4 text-[#1e3a8a]" />
            <span>Per-Class Curriculum &amp; CBC Career Pathway Assignment</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Until 2028, schools can run OBC (Grades 1–7 / Grades 10–12) alongside CBC (Grades 1–6 /
            Forms 1–6). Select each class stream’s track and subject combination below.
          </p>
        </div>

        <form onSubmit={handleSaveClassCurriculum} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Grade / Form Level
              </label>
              <input
                type="text"
                list="setup-grades-datalist"
                required
                value={cfgGradeLevel}
                onChange={(e) => {
                  const val = e.target.value;
                  setCfgGradeLevel(val);
                  const nextCurr: CurriculumType = /\bgrade\s*(10|11|12|8|9)\b/i.test(val)
                    ? 'OBC'
                    : /\bform\s*[1-6]\b/i.test(val)
                      ? 'CBC'
                      : cfgCurriculum;
                  if (nextCurr !== cfgCurriculum) setCfgCurriculum(nextCurr);
                  applyRecommendedSelection(nextCurr, val, cfgPathwayId);
                }}
                placeholder="e.g. Form 1 or Grade 10"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
              <datalist id="setup-grades-datalist">
                {grades.map((g) => (
                  <option key={g.id} value={g.gradeName} />
                ))}
                <option value="Grade 1" />
                <option value="Grade 7" />
                <option value="Grade 10" />
                <option value="Grade 12" />
                <option value="Form 1" />
                <option value="Form 5" />
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Class Stream
              </label>
              <input
                type="text"
                list="setup-classes-datalist"
                required
                value={cfgClassName}
                onChange={(e) => setCfgClassName(e.target.value)}
                placeholder="e.g. A, B, Science"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
              <datalist id="setup-classes-datalist">
                {classes.map((c) => (
                  <option key={c.id} value={c.className} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Curriculum Track
              </label>
              <select
                value={cfgCurriculum}
                onChange={(e) => {
                  const next = e.target.value === 'OBC' ? 'OBC' : 'CBC';
                  setCfgCurriculum(next);
                  applyRecommendedSelection(next, cfgGradeLevel, cfgPathwayId);
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="CBC">CBC — Competency-Based Curriculum</option>
                <option value="OBC">OBC — Outcome-Based (Phasing out 2028)</option>
              </select>
            </div>

            <div className="flex flex-col justify-end">
              <div className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-xs text-slate-700">
                <div className="text-[10px] font-bold uppercase text-slate-500">Detected Stage</div>
                <div className="font-semibold text-slate-900 truncate">
                  {formatEducationStageLabel(inferredStage)}
                </div>
              </div>
            </div>
          </div>

          {isSecondaryCbc ? (
            <div className="p-4 rounded-lg border border-blue-200 bg-blue-50/40 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    CBC Secondary Career Pathway (8 Official Pathways)
                  </label>
                  <select
                    value={cfgPathwayId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setCfgPathwayId(nextId);
                      applyRecommendedSelection('CBC', cfgGradeLevel, nextId);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {CBC_CAREER_PATHWAYS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.mathematicsType} · {p.targetSubjectCount})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2">
                  <span className="font-bold text-[#1e3a8a]">{activePathway.mathematicsType}</span>
                  {' · '}
                  <span>Target: {activePathway.targetSubjectCount}</span>
                  {activePathway.notes && (
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      {activePathway.notes}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Compulsory Subjects ({activePathway.compulsorySubjects.length}):
                </div>
                <div className="flex flex-wrap gap-2">
                  {activePathway.compulsorySubjects.map((s) => (
                    <label
                      key={s.subjectName}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white text-xs font-medium text-slate-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={cfgSelectedSubjects.includes(s.subjectName)}
                        onChange={() => toggleCfgSubject(s.subjectName)}
                      />
                      <span>{s.subjectName}</span>
                    </label>
                  ))}
                </div>
              </div>

              {activePathway.electiveGroups.map((grp) => (
                <div key={grp.label}>
                  <div className="text-xs font-semibold text-slate-700 mb-1">
                    {grp.label}:{' '}
                    <span className="font-normal text-slate-500">{grp.instruction}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {grp.options.map((opt) => (
                      <label
                        key={opt.subjectName}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white text-xs font-medium text-slate-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={cfgSelectedSubjects.includes(opt.subjectName)}
                          onChange={() => toggleCfgSubject(opt.subjectName)}
                        />
                        <span>{opt.subjectName}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4 text-[#1e3a8a]" />
                  <span>
                    Subjects Offered for {cfgGradeLevel || 'Class'} {cfgClassName} ({cfgCurriculum})
                    {inferredStage === 'upper_primary_cbc'
                      ? ' — Learners typically take up to 7 of 8 learning areas'
                      : cfgCurriculum === 'OBC' && inferredStage === 'secondary_obc'
                        ? ' — Select Core + Sciences + Humanities (Sankhani)'
                        : ''}
                  </span>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {cfgSelectedSubjects.length} selected
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {availableSubjectPoolForClass.map((sub) => (
                  <label
                    key={sub.subjectName}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-white text-xs font-medium text-slate-800 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={cfgSelectedSubjects.includes(sub.subjectName)}
                      onChange={() => toggleCfgSubject(sub.subjectName)}
                    />
                    <span>{sub.subjectName}</span>
                    {sub.category && (
                      <span className="text-[10px] text-slate-400">({sub.category})</span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingCfg}
              className="px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 disabled:opacity-50 cursor-pointer"
            >
              {savingCfg
                ? 'Saving Curriculum...'
                : `Save Class Curriculum (${cfgSelectedSubjects.length} Subjects)`}
            </button>
          </div>
        </form>

        {/* Configured Classes Table */}
        {classConfigs.length > 0 && (
          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              Configured Class Curricula ({classConfigs.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Class</th>
                    <th className="py-2 pr-3 font-semibold">Track</th>
                    <th className="py-2 pr-3 font-semibold">Stage</th>
                    <th className="py-2 pr-3 font-semibold">CBC Career Pathway</th>
                    <th className="py-2 pr-3 font-semibold">Subjects</th>
                    <th className="py-2 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classConfigs.map((cfg) => {
                    let subCount = 0;
                    try {
                      if (cfg.selectedSubjectsJson) {
                        const arr = JSON.parse(cfg.selectedSubjectsJson);
                        if (Array.isArray(arr)) subCount = arr.length;
                      }
                    } catch {
                      subCount = 0;
                    }
                    const key = `cfg-${cfg.id}`;
                    return (
                      <tr key={cfg.id}>
                        <td className="py-2 pr-3 font-bold text-slate-900">
                          {cfg.gradeLevel} {cfg.className}
                        </td>
                        <td className="py-2 pr-3 font-semibold">
                          <span
                            className={
                              cfg.curriculumType === 'OBC' ? 'text-amber-700' : 'text-[#1e3a8a]'
                            }
                          >
                            {cfg.curriculumType}
                          </span>
                        </td>
                        <td className="py-2 pr-3 text-slate-600">
                          {formatEducationStageLabel(cfg.educationStage)}
                        </td>
                        <td className="py-2 pr-3 text-slate-700">
                          {cfg.cbcPathway || '—'}
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-slate-600">
                          {subCount > 0 ? `${subCount} subjects` : 'All school subjects'}
                        </td>
                        <td className="py-2 text-right">
                          {confirmDeleteKey === key ? (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingKey === key}
                                onClick={() =>
                                  removeItem(
                                    key,
                                    `/api/it/setup/class-curricula/${cfg.id}`,
                                    `${cfg.gradeLevel} ${cfg.className} curriculum`
                                  )
                                }
                                className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="px-2 py-0.5 rounded border border-slate-300 text-slate-600 text-[11px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(key)}
                              className="text-red-500 hover:text-red-700 cursor-pointer"
                              aria-label={`Delete curriculum config for ${cfg.gradeLevel} ${cfg.className}`}
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 3. Standard Grade Levels, Class Streams & Subjects Management */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Grade Levels */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-[#1e3a8a]" />
            <span>Grade &amp; Form Levels ({grades.length})</span>
          </h2>
          <form onSubmit={addGrade} className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                placeholder="e.g. Form 1 or Grade 10"
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <select
                value={newGradeCurr}
                onChange={(e) => setNewGradeCurr(e.target.value === 'OBC' ? 'OBC' : 'CBC')}
                className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
              >
                <option value="CBC">CBC</option>
                <option value="OBC">OBC</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
            >
              Add Grade / Form
            </button>
          </form>
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {loading && grades.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">Loading grade levels...</div>
            ) : grades.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">No grade levels added yet.</div>
            ) : (
              grades.map((g) => {
                const key = `grade-${g.id}`;
                return (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold truncate">{g.gradeName}</span>
                      {g.curriculumType && (
                        <span
                          className={`text-[10px] font-bold ${
                            g.curriculumType === 'OBC' ? 'text-amber-700' : 'text-[#1e3a8a]'
                          }`}
                        >
                          {g.curriculumType}
                        </span>
                      )}
                    </div>
                    {confirmDeleteKey === key ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() =>
                            removeItem(
                              key,
                              `/api/it/setup/grades/${g.id}`,
                              `Grade level "${g.gradeName}"`
                            )
                          }
                          className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingKey === key ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white text-slate-600 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(key)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                        aria-label={`Delete grade ${g.gradeName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Classes */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900">Class Streams ({classes.length})</h2>
          <form onSubmit={addClass} className="flex gap-2">
            <input
              type="text"
              required
              value={newClass}
              onChange={(e) => setNewClass(e.target.value)}
              placeholder="e.g. A, B, East"
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
            >
              Add
            </button>
          </form>
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {loading && classes.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">Loading class streams...</div>
            ) : classes.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">No class streams added yet.</div>
            ) : (
              classes.map((c) => {
                const key = `class-${c.id}`;
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                  >
                    <span className="font-semibold">{c.className}</span>
                    {confirmDeleteKey === key ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() =>
                            removeItem(
                              key,
                              `/api/it/setup/classes/${c.id}`,
                              `Class stream "${c.className}"`
                            )
                          }
                          className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingKey === key ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white text-slate-600 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(key)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                        aria-label={`Delete class ${c.className}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Subjects */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900">Subjects ({subjects.length})</h2>
          <form onSubmit={addSubject} className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Subject Name"
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={newShort}
                onChange={(e) => setNewShort(e.target.value)}
                placeholder="Code"
                className="w-20 px-2.5 py-2 border border-slate-300 rounded-lg text-sm uppercase"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={newSubjectCurr}
                onChange={(e) =>
                  setNewSubjectCurr(
                    e.target.value === 'OBC' ? 'OBC' : e.target.value === 'CBC' ? 'CBC' : 'BOTH'
                  )
                }
                className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
              >
                <option value="BOTH">OBC &amp; CBC</option>
                <option value="CBC">CBC Only</option>
                <option value="OBC">OBC Only</option>
              </select>
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
              >
                Add Subject
              </button>
            </div>
          </form>
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {loading && subjects.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">Loading subjects...</div>
            ) : subjects.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">No subjects added yet.</div>
            ) : (
              subjects.map((s) => {
                const key = `subject-${s.id}`;
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold">{s.subjectName}</span>
                      <span className="ml-2 text-xs font-mono text-slate-500">({s.shortName})</span>
                      {s.curriculumType && s.curriculumType !== 'BOTH' && (
                        <span
                          className={`ml-1.5 text-[10px] font-bold ${
                            s.curriculumType === 'OBC' ? 'text-amber-700' : 'text-[#1e3a8a]'
                          }`}
                        >
                          {s.curriculumType}
                        </span>
                      )}
                    </div>
                    {confirmDeleteKey === key ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() =>
                            removeItem(
                              key,
                              `/api/it/setup/subjects/${s.id}`,
                              `Subject "${s.subjectName}"`
                            )
                          }
                          className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingKey === key ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white text-slate-600 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(key)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                        aria-label={`Delete subject ${s.subjectName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
