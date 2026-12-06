import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Edit2, FileDown, Plus, Trash2 } from 'lucide-react';
import api, { getAuthorizedPdfUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';

const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

export default function ResultsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canManage = user?.role === 'admin' || user?.role === 'faculty';

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(
    user?.role === 'student' ? user.studentId : searchParams.get('studentId') || ''
  );
  const [semester, setSemester] = useState('');
  const [resultData, setResultData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add Marks modal
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({ subjectId: '', semester: '1st', marks: '' });

  // Bulk Edit Semester modal
  const [editOpen, setEditOpen] = useState(false);
  const [editMarks, setEditMarks] = useState({});

  useEffect(() => {
    api.get('/subjects').then((res) => {
      setSubjects(res.data.subjects);
      if (res.data.subjects.length > 0) {
        setAddForm((prev) => ({ ...prev, subjectId: res.data.subjects[0]._id }));
      }
    });

    if (canManage) {
      api.get('/students').then((res) => {
        setStudents(res.data.students);
        setSelectedStudentId((prev) => prev || res.data.students[0]?.studentId || '');
      });
    } else if (user?.role === 'student') {
      setSelectedStudentId(user.studentId);
    }
  }, [canManage, user]);

  const loadResults = useCallback(async () => {
    if (!selectedStudentId) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/results/${selectedStudentId}`, {
        params: semester ? { semester } : {},
      });
      setResultData(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load results.');
      setResultData(null);
    } finally {
      setLoading(false);
    }
  }, [selectedStudentId, semester]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleStudentChange = (id) => {
    setSelectedStudentId(id);
    setSearchParams(id ? { studentId: id } : {});
  };

  const handleAddMarks = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post(`/results/${selectedStudentId}`, {
        subjectId: addForm.subjectId,
        semester: addForm.semester,
        marks: Number(addForm.marks),
      });
      setSuccess(data.message);
      setAddOpen(false);
      setAddForm((prev) => ({ ...prev, marks: '' }));
      loadResults();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add marks.');
    }
  };

  const openBulkEdit = () => {
    if (!resultData?.courses?.length) return;
    const map = {};
    resultData.courses.forEach((c) => {
      map[c.subjectName] = c.marks;
    });
    setEditMarks(map);
    setError('');
    setEditOpen(true);
  };

  const handleBulkUpdate = async (e) => {
    e.preventDefault();
    if (!semester) return;
    setError('');
    setSuccess('');
    try {
      const updates = Object.entries(editMarks).map(([subjectName, marks]) => ({
        subjectName,
        marks: Number(marks),
      }));
      const { data } = await api.put(`/results/${selectedStudentId}/semester/${semester}`, {
        updates,
      });
      setSuccess(data.message);
      setEditOpen(false);
      loadResults();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update marks.');
    }
  };

  const handleDeleteEntry = async (id) => {
    try {
      await api.delete(`/results/entry/${id}`);
      setSuccess('Result entry removed.');
      loadResults();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete entry.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Academic Results & GPA</h2>
          <p className="text-sm text-slate-500">
            {semester ? `${semester} Semester SGPA breakdown` : 'Cumulative CGPA & completed courses'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {selectedStudentId && (
            <a
              href={getAuthorizedPdfUrl(`/reports/transcript/${selectedStudentId}/pdf`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileDown className="h-4 w-4 text-emerald-700" />
              Transcript PDF
            </a>
          )}
          {canManage && selectedStudentId && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setAddOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" /> Add Marks
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2">
        {canManage ? (
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Select Student
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => handleStudentChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              {students.map((st) => (
                <option key={st.studentId} value={st.studentId}>
                  {st.studentId} — {st.name} ({st.program})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="flex items-center">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Student</p>
              <p className="text-sm font-semibold text-slate-900">
                {user?.name} ({user?.studentId})
              </p>
            </div>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
            Semester View
          </label>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
          >
            <option value="">All Semesters (Cumulative CGPA)</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                {s} Semester (SGPA)
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {/* Summary Banner */}
      {resultData && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase text-slate-500">Courses</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{resultData.totalCourses}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase text-slate-500">Credit Hours</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{resultData.totalCreditHours}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase text-slate-500">
              {semester ? 'Semester SGPA' : 'Cumulative CGPA'}
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {resultData.gpa.toFixed(2)}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase text-slate-500">Academic Standing</p>
            <div className="mt-2">
              <StatusBadge status={resultData.standing?.label || 'N/A'} />
            </div>
          </div>
        </div>
      )}

      {/* Results Table */}
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        {canManage && semester && resultData?.courses?.length > 0 && (
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <span className="text-xs font-semibold uppercase text-slate-600">
              {semester} Semester Marks
            </span>
            <button
              type="button"
              onClick={openBulkEdit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
            >
              <Edit2 className="h-3.5 w-3.5" /> Edit Semester Marks
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-3.5">Semester</th>
                <th className="px-4 py-3.5">Subject</th>
                <th className="px-4 py-3.5">Marks</th>
                <th className="px-4 py-3.5">Grade</th>
                <th className="px-4 py-3.5">Credits</th>
                <th className="px-4 py-3.5">Status</th>
                {canManage && <th className="px-4 py-3.5 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    Loading results...
                  </td>
                </tr>
              ) : !resultData || resultData.courses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No results recorded for this selection.
                  </td>
                </tr>
              ) : (
                resultData.courses.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-600">{c.semester}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{c.subjectName}</td>
                    <td className="px-4 py-3">{c.marks}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{c.grade}</td>
                    <td className="px-4 py-3 text-slate-600">{c.creditHours}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(c._id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Marks Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Subject Marks" maxWidth="max-w-md">
        <form onSubmit={handleAddMarks} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Subject</label>
            <select
              value={addForm.subjectId}
              onChange={(e) => setAddForm({ ...addForm, subjectId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              required
            >
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.code} — {s.name} ({s.creditHours} cr)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Semester</label>
            <select
              value={addForm.semester}
              onChange={(e) => setAddForm({ ...addForm, semester: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s} Semester
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Marks (0 - 100)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={addForm.marks}
              onChange={(e) => setAddForm({ ...addForm, marks: e.target.value })}
              placeholder="e.g. 88"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Save Marks
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Semester Marks Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit ${semester} Semester Marks`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleBulkUpdate} className="space-y-3">
          {Object.entries(editMarks).map(([subjName, mark]) => (
            <div key={subjName} className="flex items-center justify-between gap-4">
              <label className="text-sm font-medium text-slate-700">{subjName}</label>
              <input
                type="number"
                min={0}
                max={100}
                value={mark}
                onChange={(e) =>
                  setEditMarks((prev) => ({ ...prev, [subjName]: e.target.value }))
                }
                className="w-24 rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                required
              />
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Update Marks
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
