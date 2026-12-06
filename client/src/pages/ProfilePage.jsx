import { useState, useEffect } from 'react';
import { Camera, KeyRound, Save } from 'lucide-react';
import api, { getStudentAvatarUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, updateStoredUser } = useAuth();
  const [form, setForm] = useState({});
  const [avatarFile, setAvatarFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      email: user.email || '',
      program: user.program || '',
      education: user.education || '',
      department: user.department || '',
      contact: user.contact || '',
      gender: user.gender || 'Male',
      birthday: user.birthday || '',
      address: user.address || '',
    });
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      if (user.role === 'student') {
        const fd = new FormData();
        fd.append('name', form.name);
        fd.append('email', form.email);
        fd.append('program', form.program);
        fd.append('contact', form.contact);
        fd.append('gender', form.gender);
        fd.append('birthday', form.birthday);
        fd.append('address', form.address);
        if (avatarFile) fd.append('avatar', avatarFile);

        const { data } = await api.put(`/students/${user.studentId}`, fd);
        updateStoredUser({ ...data.student, role: 'student' });
        setAvatarFile(null);
        setPreviewUrl('');
        setProfileMsg(data.message);
      } else if (user.role === 'faculty') {
        const { data } = await api.put(`/faculty/${user._id}`, {
          name: form.name,
          email: form.email,
          education: form.education,
          department: form.department,
          contact: form.contact,
          gender: form.gender,
          birthday: form.birthday,
          address: form.address,
        });
        updateStoredUser({ ...data.faculty, role: 'faculty' });
        setProfileMsg(data.message);
      }
    } catch (err) {
      setProfileErr(err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPassErr('New password and confirmation do not match.');
      return;
    }
    setSavingPass(true);
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      setPassMsg(data.message);
      setPasswords({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPassErr(err.response?.data?.message || 'Password change failed.');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          {user?.role === 'admin' ? 'Account Security' : 'My Profile & Security'}
        </h2>
        <p className="text-sm text-slate-500">
          Manage your personal details and keep your password secure
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {user?.role !== 'admin' && (
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 lg:col-span-2">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Profile Details</h3>

            {profileErr && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {profileErr}
              </div>
            )}
            {profileMsg && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                {profileMsg}
              </div>
            )}

            {user?.role === 'student' && (
              <div className="mb-6 flex items-center gap-4">
                <div className="relative h-20 w-20">
                  <img
                    src={previewUrl || getStudentAvatarUrl(user.avatar)}
                    alt={user.name}
                    onError={(e) => {
                      e.currentTarget.src = '/assets/default.png';
                    }}
                    className="h-20 w-20 rounded-full border-2 border-emerald-200 object-cover"
                  />
                  <label className="absolute bottom-0 right-0 cursor-pointer rounded-full bg-emerald-600 p-1.5 text-white shadow hover:bg-emerald-700">
                    <Camera className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setAvatarFile(f);
                          setPreviewUrl(URL.createObjectURL(f));
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{user.name}</p>
                  <p className="font-mono text-xs text-slate-500">Student ID: {user.studentId}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleProfileSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
                <input
                  value={form.name || ''}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                <input
                  type="email"
                  value={form.email || ''}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              {user?.role === 'student' ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Program</label>
                  <input
                    value={form.program || ''}
                    onChange={(e) => setForm({ ...form, program: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    required
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Department
                    </label>
                    <input
                      value={form.department || ''}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Education
                    </label>
                    <input
                      value={form.education || ''}
                      onChange={(e) => setForm({ ...form, education: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Contact</label>
                <input
                  value={form.contact || ''}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Gender</label>
                <select
                  value={form.gender || 'Male'}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Address</label>
                <input
                  value={form.address || ''}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  required
                />
              </div>
              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Change Password */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="mb-4 flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-emerald-700" />
            <h3 className="text-lg font-semibold text-slate-900">Change Password</h3>
          </div>

          {passErr && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {passErr}
            </div>
          )}
          {passMsg && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {passMsg}
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Current Password
              </label>
              <input
                type="password"
                value={passwords.oldPassword}
                onChange={(e) => setPasswords({ ...passwords, oldPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                New Password (min 6 chars)
              </label>
              <input
                type="password"
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Confirm New Password
              </label>
              <input
                type="password"
                minLength={6}
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={savingPass}
              className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
