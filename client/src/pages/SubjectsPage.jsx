import { useEffect, useState } from 'react';
import { BookOpen, Edit2, Plus, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

export default function SubjectsPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'faculty';

  const [subjects, setSubjects] = useState([]);
  const [semesterFilter, setSemesterFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    creditHours: 3,
    semester: '1st',
    department: 'Computer Science',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/subjects', {
        params: semesterFilter ? { semester: semesterFilter } : {},
      });
      setSubjects(data.subjects);
    } catch {
      setError('Failed to load subjects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, [semesterFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      code: '',
      name: '',
      creditHours: 3,
      semester: '1st',
      department: 'Computer Science',
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (subj) => {
    setEditing(subj);
    setForm({
      code: subj.code,
      name: subj.name,
      creditHours: subj.creditHours,
      semester: subj.semester,
      department: subj.department,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editing) {
        const { data } = await api.put(`/subjects/${editing._id}`, form);
        setSuccess(data.message);
      } else {
        const { data } = await api.post('/subjects', form);
        setSuccess(data.message);
      }
      setModalOpen(false);
      loadSubjects();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save subject.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/subjects/${id}`);
      setSuccess('Subject deleted.');
      loadSubjects();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete subject.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Course Catalog & Credit Hours</h2>
          <p className="text-sm text-slate-500">
            Unified subjects & credit hours used for accurate SGPA and CGPA calculation
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
          >
            <option value="">All Semesters</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                {s} Semester
              </option>
            ))}
          </select>

          {canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" /> Add Subject
            </button>
          )}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <p className="col-span-full py-10 text-center text-sm text-slate-500">
            Loading courses...
          </p>
        ) : subjects.length === 0 ? (
          <p className="col-span-full py-10 text-center text-sm text-slate-500">
            No subjects found.
          </p>
        ) : (
          subjects.map((subj) => (
            <div
              key={subj._id}
              className="flex flex-col justify-between rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700">
                    {subj.code}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {subj.semester} Sem
                  </span>
                </div>
                <h3 className="mt-3 flex items-center gap-2 text-base font-semibold text-slate-900">
                  <BookOpen className="h-4 w-4 text-emerald-600" />
                  {subj.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{subj.department}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-slate-700">
                  {subj.creditHours} Credit {subj.creditHours === 1 ? 'Hour' : 'Hours'}
                </span>
                {canManage && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(subj)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      title="Edit subject"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    {user?.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleDelete(subj._id)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                        title="Delete subject"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Subject' : 'Add Subject'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Course Code</label>
            <input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="e.g. CS301"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Subject Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Operating Systems"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Credit Hours</label>
              <input
                type="number"
                min={1}
                max={6}
                value={form.creditHours}
                onChange={(e) => setForm({ ...form, creditHours: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Semester</label>
              <select
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Department</label>
            <input
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Save Subject
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
