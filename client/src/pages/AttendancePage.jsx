import { useEffect, useState, useCallback } from 'react';
import { CalendarCheck, Check, Eye, Trash2, Users } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';

export default function AttendancePage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'admin' || user?.role === 'faculty';

  if (!isStaff) {
    return <StudentAttendanceView studentId={user?.studentId} />;
  }

  return <StaffAttendanceView isAdmin={user?.role === 'admin'} />;
}

function StudentAttendanceView({ studentId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) return;
    api
      .get(`/attendance/student/${studentId}`)
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [studentId]);

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading your attendance...</div>;
  }

  const stats = data?.stats || { total: 0, present: 0, late: 0, absent: 0, percentage: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">My Attendance Record</h2>
        <p className="text-sm text-slate-500">
          Summary and daily attendance logs for your student account
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Classes</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase text-emerald-600">Present</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.present}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase text-amber-600">Late</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{stats.late}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase text-rose-600">Absent</p>
          <p className="mt-1 text-2xl font-bold text-rose-700">{stats.absent}</p>
        </div>
        <div className="col-span-2 rounded-2xl bg-emerald-700 p-4 text-white shadow-sm sm:col-span-1">
          <p className="text-xs font-semibold uppercase text-emerald-100">Attendance %</p>
          <p className="mt-1 text-2xl font-bold">{stats.percentage}%</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Recorded By</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.records || []).length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                  No attendance records found.
                </td>
              </tr>
            ) : (
              data.records.map((r) => (
                <tr key={r._id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                    {r.date}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {r.markedByName || r.markedByRole || '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StaffAttendanceView({ isAdmin }) {
  const [tab, setTab] = useState('take'); // 'take' | 'history' | 'roster'
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rosterStudents, setRosterStudents] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [dates, setDates] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editDate, setEditDate] = useState(null);
  const [editRecords, setEditRecords] = useState([]);

  const loadRoster = useCallback(async () => {
    const [activeRes, allRes] = await Promise.all([
      api.get('/students', { params: { attendanceOnly: 'true' } }),
      api.get('/students'),
    ]);
    setRosterStudents(activeRes.data.students);
    setAllStudents(allRes.data.students);
    const defaults = {};
    activeRes.data.students.forEach((s) => {
      defaults[s.studentId] = 'absent';
    });
    setStatuses(defaults);
  }, []);

  const loadDates = useCallback(async () => {
    const { data } = await api.get('/attendance/dates');
    setDates(data.dates);
  }, []);

  useEffect(() => {
    loadRoster();
    loadDates();
  }, [loadRoster, loadDates]);

  const handleSubmitAttendance = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const records = rosterStudents.map((s) => ({
        studentId: s.studentId,
        status: statuses[s.studentId] || 'absent',
      }));
      const { data: res } = await api.post('/attendance', { date, records });
      setSuccess(res.message);
      loadDates();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance.');
    }
  };

  const markAll = (value) => {
    const next = {};
    rosterStudents.forEach((s) => {
      next[s.studentId] = value;
    });
    setStatuses(next);
  };

  const openEditSession = async (dt) => {
    setError('');
    const { data } = await api.get(`/attendance/date/${dt}`);
    setEditDate(dt);
    setEditRecords(data.records);
  };

  const handleUpdateSession = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const payload = editRecords.map((r) => ({
        studentId: r.studentId,
        status: r.status,
      }));
      const { data } = await api.put(`/attendance/date/${editDate}`, { records: payload });
      setSuccess(data.message);
      setEditDate(null);
      loadDates();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.');
    }
  };

  const handleDeleteSession = async (dt) => {
    try {
      const { data } = await api.delete(`/attendance/date/${dt}`);
      setSuccess(data.message);
      loadDates();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete session.');
    }
  };

  const toggleRoster = async (student) => {
    try {
      await api.patch(`/students/${student.studentId}/attendance-roster`, {
        isAttendanceActive: !student.isAttendanceActive,
      });
      loadRoster();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update roster.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Attendance Management</h2>
          <p className="text-sm text-slate-500">
            Take daily class attendance, edit past sessions, and manage the class roster
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          {[
            { key: 'take', label: 'Take Attendance', icon: CalendarCheck },
            { key: 'history', label: 'History', icon: Eye },
            { key: 'roster', label: 'Class Roster', icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setError('');
                  setSuccess('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  tab === t.key
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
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

      {tab === 'take' && (
        <form
          onSubmit={handleSubmitAttendance}
          className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50 px-5 py-4">
            <div className="flex items-center gap-3">
              <label className="text-sm font-semibold text-slate-700">Session Date:</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => markAll('present')}
                className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={() => markAll('absent')}
                className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Mark All Absent
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">SL</th>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rosterStudents.map((st, idx) => (
                  <tr key={st.studentId}>
                    <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                      {st.studentId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{st.name}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-3">
                        {['present', 'absent', 'late'].map((opt) => (
                          <label
                            key={opt}
                            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold capitalize"
                          >
                            <input
                              type="radio"
                              name={`attn-${st.studentId}`}
                              checked={statuses[st.studentId] === opt}
                              onChange={() =>
                                setStatuses((prev) => ({ ...prev, [st.studentId]: opt }))
                              }
                            />
                            <span
                              className={
                                opt === 'present'
                                  ? 'text-emerald-700'
                                  : opt === 'late'
                                    ? 'text-amber-700'
                                    : 'text-rose-700'
                              }
                            >
                              {opt}
                            </span>
                          </label>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-5 py-4 text-right">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Check className="h-4 w-4" /> Submit Attendance
            </button>
          </div>
        </form>
      )}

      {tab === 'history' && (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Present</th>
                <th className="px-4 py-3.5">Late</th>
                <th className="px-4 py-3.5">Absent</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No attendance sessions recorded yet.
                  </td>
                </tr>
              ) : (
                dates.map((d) => (
                  <tr key={d.date} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                      {d.date}
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">{d.present}</td>
                    <td className="px-4 py-3 font-semibold text-amber-700">{d.late}</td>
                    <td className="px-4 py-3 font-semibold text-rose-700">{d.absent}</td>
                    <td className="px-4 py-3 text-slate-600">{d.total}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditSession(d.date)}
                          className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          View / Edit
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSession(d.date)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'roster' && (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-600">
            Toggle which registered students appear in the Take Attendance sheet (synced directly with
            student profiles).
          </div>
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Student ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Program</th>
                <th className="px-4 py-3 text-right">In Attendance Roster</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allStudents.map((st) => (
                <tr key={st.studentId}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{st.studentId}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{st.name}</td>
                  <td className="px-4 py-3 text-slate-600">{st.program}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleRoster(st)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        st.isAttendanceActive
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st.isAttendanceActive ? 'Active in Roster' : 'Inactive (Click to Add)'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Attendance Session Modal */}
      <Modal
        open={Boolean(editDate)}
        onClose={() => setEditDate(null)}
        title={`Attendance for ${editDate}`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleUpdateSession} className="space-y-3">
          <div className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">
            {editRecords.map((rec, idx) => (
              <div key={rec._id || rec.studentId} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {rec.student?.name || rec.studentId}
                  </p>
                  <p className="font-mono text-xs text-slate-500">{rec.studentId}</p>
                </div>
                <div className="flex gap-3">
                  {['present', 'absent', 'late'].map((opt) => (
                    <label
                      key={opt}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold capitalize"
                    >
                      <input
                        type="radio"
                        name={`edit-${rec.studentId}`}
                        checked={rec.status === opt}
                        onChange={() => {
                          const next = [...editRecords];
                          next[idx] = { ...rec, status: opt };
                          setEditRecords(next);
                        }}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setEditDate(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Update Attendance
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
