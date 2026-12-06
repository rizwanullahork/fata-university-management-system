import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Camera, FileDown, Save } from 'lucide-react';
import api, { getAuthorizedPdfUrl, getStudentAvatarUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function StudentDetailPage() {
  const { studentId } = useParams();
  const { user } = useAuth();
  const canEdit = user?.role === 'admin';

  const [student, setStudent] = useState(null);
  const [form, setForm] = useState({});
  const [avatarFile, setAvatarFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/students/${studentId}`)
      .then((res) => {
        setStudent(res.data.student);
        setForm({
          name: res.data.student.name,
          email: res.data.student.email,
          program: res.data.student.program,
          contact: res.data.student.contact,
          gender: res.data.student.gender,
          address: res.data.student.address,
          birthday: res.data.student.birthday,
        });
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load student.'))
      .finally(() => setLoading(false));
  }, [studentId]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (avatarFile) fd.append('avatar', avatarFile);

      const { data } = await api.put(`/students/${studentId}`, fd);
      setStudent(data.student);
      setAvatarFile(null);
      setPreviewUrl('');
      setMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading student profile...</div>;
  }

  if (!student) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-rose-600">{error || 'Student not found.'}</p>
        <Link to="/students" className="mt-4 inline-block text-sm font-semibold text-emerald-700">
          &larr; Back to Students
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/students"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Students
        </Link>

        <div className="flex gap-2.5">
          <Link
            to={`/results?studentId=${student.studentId}`}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <Award className="h-4 w-4" /> View Results & CGPA
          </Link>
          <a
            href={getAuthorizedPdfUrl(`/reports/transcript/${student.studentId}/pdf`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <FileDown className="h-4 w-4" /> Transcript PDF
          </a>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile Card */}
        <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
          <div className="relative mx-auto mb-4 h-36 w-36">
            <img
              src={previewUrl || getStudentAvatarUrl(student.avatar)}
              alt={student.name}
              onError={(e) => {
                e.currentTarget.src = '/assets/default.png';
              }}
              className="h-36 w-36 rounded-full border-4 border-emerald-100 object-cover shadow"
            />
            {canEdit && (
              <label className="absolute bottom-1 right-1 cursor-pointer rounded-full bg-emerald-600 p-2 text-white shadow hover:bg-emerald-700">
                <Camera className="h-4 w-4" />
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            )}
          </div>
          <h3 className="text-lg font-bold text-slate-900">{student.name}</h3>
          <p className="font-mono text-xs text-slate-500">ID: {student.studentId}</p>
          <span className="mt-2 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {student.program}
          </span>
          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-left text-xs text-slate-600">
            <p>
              <strong className="text-slate-800">Email:</strong> {student.email}
            </p>
            <p>
              <strong className="text-slate-800">Contact:</strong> {student.contact}
            </p>
            <p>
              <strong className="text-slate-800">Birthday:</strong> {student.birthday}
            </p>
            <p>
              <strong className="text-slate-800">Address:</strong> {student.address}
            </p>
          </div>
        </div>

        {/* Details / Edit Form */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 lg:col-span-2">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">
            {canEdit ? 'Edit Student Information' : 'Student Information'}
          </h3>
          <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
              <input
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={!canEdit}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
              <input
                type="email"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                disabled={!canEdit}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Program</label>
              <input
                value={form.program || ''}
                onChange={(e) => setForm({ ...form, program: e.target.value })}
                disabled={!canEdit}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Contact</label>
              <input
                value={form.contact || ''}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                disabled={!canEdit}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Gender</label>
              <select
                value={form.gender || 'Male'}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                disabled={!canEdit}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Birthday</label>
              <input
                type="date"
                value={form.birthday || ''}
                onChange={(e) => setForm({ ...form, birthday: e.target.value })}
                disabled={!canEdit}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Address</label>
              <input
                value={form.address || ''}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                disabled={!canEdit}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                required
              />
            </div>
            {canEdit && (
              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
