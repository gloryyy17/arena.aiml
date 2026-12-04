import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  GraduationCap,
  Award,
  Calendar,
  Mail,
  Phone,
  Pencil,
  CheckCircle2,
  ExternalLink,
  Briefcase,
  Sparkles,
  Globe,
  Code2,
  X,
  RefreshCw,
  Share2,
  Check,
  ShieldCheck,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../api/axios';
import { studentNavItems } from '../../utils/studentNav';

const StudentProfile = () => {
  const { user, updateUser } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedProfile, setCopiedProfile] = useState(false);

  const [form, setForm] = useState({
    name: '',
    headline: '',
    bio: '',
    department: '',
    studentId: '',
    semester: '',
    graduationYear: '',
    cgpa: '',
    location: '',
    phone: '',
    skillsText: '',
    interestsText: '',
    linkedin: '',
    github: '',
    portfolio: '',
  });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        headline:
          user.headline ||
          `B.Tech ${user.department || 'AI & Data Science'} Student • S.B. Jain Institute`,
        bio:
          user.bio ||
          'Enthusiastic undergraduate exploring AI, full-stack engineering, and collaborative campus hackathons. Actively participating in technical workshops and student innovation clubs.',
        department: user.department || 'AI & Data Science',
        studentId: user.studentId || 'SBJIT-AIML-2026',
        semester: user.semester || '6th Semester',
        graduationYear: user.graduationYear || '2027',
        cgpa: user.cgpa || '8.6',
        location: user.location || 'Nagpur, Maharashtra • S.B. Jain Institute',
        phone: user.phone || '',
        skillsText:
          user.skills && user.skills.length > 0
            ? user.skills.join(', ')
            : 'Python, Machine Learning, React, Node.js, Problem Solving',
        interestsText:
          user.interests && user.interests.length > 0
            ? user.interests.join(', ')
            : 'AI & ML, Hackathons, UI/UX, Cloud',
        linkedin: user.socialLinks?.linkedin || '',
        github: user.socialLinks?.github || '',
        portfolio: user.socialLinks?.portfolio || '',
      });
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/registrations/my-registrations').catch(() => ({ data: { registrations: [] } })),
      api.get('/certificates/my-certificates').catch(() => ({ data: { certificates: [] } })),
    ])
      .then(([regRes, certRes]) => {
        if (!active) return;
        setRegistrations(regRes.data?.registrations || []);
        setCertificates(certRes.data?.certificates || []);
      })
      .finally(() => {
        if (active) setLoadingActivity(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSaveMsg('');
    try {
      const payload = {
        name: form.name.trim(),
        headline: form.headline.trim(),
        bio: form.bio.trim(),
        department: form.department.trim(),
        studentId: form.studentId.trim(),
        semester: form.semester.trim(),
        graduationYear: form.graduationYear.trim(),
        cgpa: form.cgpa.trim(),
        location: form.location.trim(),
        phone: form.phone.trim(),
        skills: form.skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        interests: form.interestsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        socialLinks: {
          linkedin: form.linkedin.trim(),
          github: form.github.trim(),
          portfolio: form.portfolio.trim(),
        },
      };

      const res = await api.put('/auth/profile', payload);
      if (res.data?.user) {
        updateUser(res.data.user);
      }
      setEditOpen(false);
      setSaveMsg('Profile updated successfully!');
      setTimeout(() => setSaveMsg(''), 3500);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCopyProfile = () => {
    const summary = `${form.name} — ${form.headline} (${user?.email})`;
    navigator.clipboard.writeText(summary);
    setCopiedProfile(true);
    setTimeout(() => setCopiedProfile(false), 2000);
  };

  const confirmedRegs = registrations.filter((r) => r.registrationStatus === 'confirmed');
  const skillsList = form.skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const interestsList = form.interestsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const initials = (user?.name || 'S')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const navItems = user?.role === 'student' ? studentNavItems : undefined;

  return (
    <DashboardLayout navItems={navItems}>
      <div className="max-w-5xl mx-auto space-y-6">
        {saveMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono flex items-center gap-2">
            <CheckCircle2 size={16} /> {saveMsg}
          </div>
        )}

        {/* LinkedIn-style Top Profile Card */}
        <div className="rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] overflow-hidden shadow-sm">
          {/* Cover Banner */}
          <div className="h-36 md:h-44 bg-gradient-to-r from-[#1E2B60] via-[#5B47FB] to-[#06B6D4] relative">
            <div
              className="absolute inset-0 opacity-15"
              style={{
                backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
                backgroundSize: '18px 18px',
              }}
            />
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <button
                onClick={handleCopyProfile}
                className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white text-xs font-mono flex items-center gap-1.5 transition-colors"
              >
                {copiedProfile ? <Check size={13} /> : <Share2 size={13} />}
                {copiedProfile ? 'Copied' : 'Share'}
              </button>
              <button
                onClick={() => setEditOpen(true)}
                className="px-3.5 py-1.5 rounded-full bg-white text-[#1A1A1C] text-xs font-mono font-semibold hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-sm"
              >
                <Pencil size={13} /> Edit Profile
              </button>
            </div>
          </div>

          {/* Profile Info Body */}
          <div className="px-6 md:px-8 pb-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 md:-mt-14 mb-5 relative z-10">
              <div className="w-24 h-24 md:w-28 md:h-28 rounded-full border-4 border-bg-light dark:border-[#1A1A1E] bg-gradient-to-br from-[#5B47FB] to-[#06B6D4] text-white flex items-center justify-center font-display text-3xl md:text-4xl font-bold shadow-lg">
                {initials}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Open to Hackathons & Teams
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-mono font-semibold">
                  <ShieldCheck size={13} /> Verified {user?.role?.toUpperCase() || 'STUDENT'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl md:text-3xl font-bold">
                    {form.name || user?.name}
                  </h1>
                  {form.studentId && (
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full border border-border-light dark:border-border-dark opacity-70">
                      {form.studentId}
                    </span>
                  )}
                </div>

                <p className="text-sm md:text-base font-medium opacity-85">{form.headline}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs opacity-65 pt-1">
                  <span className="flex items-center gap-1">
                    <MapPin size={13} className="text-accent" /> {form.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <GraduationCap size={13} className="text-accent" /> Dept. of {form.department}
                  </span>
                  <span className="flex items-center gap-1">
                    <Mail size={13} className="text-accent" /> {user?.email}
                  </span>
                </div>
              </div>

              {/* Right Quick Highlights */}
              <div className="lg:col-span-4 p-4 rounded-2xl border border-border-light dark:border-border-dark bg-white/70 dark:bg-[#242429]/70 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] dark:text-blue-400 flex items-center justify-center shrink-0">
                    <GraduationCap size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">S.B. Jain Institute</p>
                    <p className="text-[11px] opacity-60 truncate">
                      {form.semester} • Class of {form.graduationYear}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border-light dark:border-border-dark text-center">
                  <div>
                    <p className="font-mono text-base font-bold text-accent">{confirmedRegs.length}</p>
                    <p className="text-[10px] font-mono opacity-60 uppercase">Events</p>
                  </div>
                  <div>
                    <p className="font-mono text-base font-bold text-emerald-500">{certificates.length}</p>
                    <p className="text-[10px] font-mono opacity-60 uppercase">Certs</p>
                  </div>
                  <div>
                    <p className="font-mono text-base font-bold">{skillsList.length}</p>
                    <p className="text-[10px] font-mono opacity-60 uppercase">Skills</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main 2-Column LinkedIn Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Primary Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* About */}
            <section className="p-6 rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">About</h2>
                <button
                  onClick={() => setEditOpen(true)}
                  className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5"
                  title="Edit About"
                >
                  <Pencil size={14} />
                </button>
              </div>
              <p className="text-sm opacity-80 leading-relaxed whitespace-pre-line">{form.bio}</p>
            </section>

            {/* Campus Experience & Event Participation */}
            <section className="p-6 rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Briefcase size={18} className="text-accent" /> Campus Activity & Event Participation
                </h2>
                <Link
                  to="/dashboard"
                  className="text-xs font-mono text-accent hover:underline"
                >
                  + Join Events
                </Link>
              </div>

              {loadingActivity ? (
                <p className="text-xs font-mono opacity-60 py-4">Loading activity timeline...</p>
              ) : confirmedRegs.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-border-light dark:border-border-dark text-center space-y-2">
                  <p className="text-xs opacity-65">
                    No event participations recorded yet. Register for campus hackathons, workshops, or fests to showcase them here!
                  </p>
                  <Link
                    to="/dashboard"
                    className="inline-block text-xs font-mono text-accent hover:underline"
                  >
                    Explore Upcoming Events →
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {confirmedRegs.map((reg) => {
                    const ev = reg.event || {};
                    return (
                      <div
                        key={reg._id}
                        className="flex gap-3.5 pb-4 border-b last:border-b-0 last:pb-0 border-border-light/60 dark:border-border-dark/60"
                      >
                        <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0 mt-0.5">
                          <Calendar size={18} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-display text-base font-semibold">
                              {ev.title || 'Campus Event'}
                            </h3>
                            <span className="font-mono text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-sticker text-ink-light font-bold">
                              {ev.category || 'Event'}
                            </span>
                          </div>
                          <p className="text-xs opacity-70 mt-0.5">
                            Participant • {ev.venue || 'Campus Arena'}
                            {ev.startDate
                              ? ` • ${new Date(ev.startDate).toLocaleDateString('en-IN', {
                                  month: 'short',
                                  year: 'numeric',
                                })}`
                              : ''}
                          </p>
                          {ev._id && (
                            <Link
                              to={`/events/${ev._id}`}
                              className="inline-flex items-center gap-1 text-[11px] font-mono text-accent hover:underline mt-1.5"
                            >
                              View Event <ExternalLink size={11} />
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Licenses & Certifications */}
            <section className="p-6 rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Award size={18} className="text-emerald-500" /> Licenses & Certifications
                </h2>
                <Link
                  to="/dashboard/certificates"
                  className="text-xs font-mono text-accent hover:underline"
                >
                  Open Certificates →
                </Link>
              </div>

              {certificates.length === 0 ? (
                <p className="text-xs opacity-65">
                  Verified S.B. Jain & AURON certificates earned from attended events will automatically display here.
                </p>
              ) : (
                <div className="space-y-3">
                  {certificates.map((cert) => (
                    <div
                      key={cert._id || cert.verificationId}
                      className="p-4 rounded-2xl border border-border-light dark:border-border-dark bg-white/70 dark:bg-[#242429]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Award size={18} />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-semibold">
                            {cert.eventName || cert.event?.title} — {cert.certificateType || 'Participation'}
                          </h3>
                          <p className="text-xs opacity-70">
                            S.B. Jain Institute • AURON AI
                          </p>
                          <p className="font-mono text-[11px] opacity-55 mt-0.5">
                            Credential ID: {cert.verificationId}
                          </p>
                        </div>
                      </div>

                      <Link
                        to="/dashboard/certificates"
                        className="px-3.5 py-1.5 rounded-full border border-border-light dark:border-border-dark text-xs font-mono hover:border-accent hover:text-accent transition-colors self-start sm:self-center shrink-0"
                      >
                        Show Credential ↗
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Sidebar Column */}
          <div className="lg:col-span-4 space-y-6">
            {/* Education */}
            <section className="p-6 rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] space-y-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <GraduationCap size={18} className="text-accent" /> Education
              </h2>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold">
                  S.B. Jain Institute of Technology, Management & Research
                </h3>
                <p className="text-xs opacity-75">B.Tech • {form.department}</p>
                <p className="text-xs font-mono opacity-60">
                  {form.semester} • Graduating {form.graduationYear}
                </p>
                {form.cgpa && (
                  <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold pt-1">
                    CGPA: {form.cgpa} / 10
                  </p>
                )}
              </div>
            </section>

            {/* Skills */}
            <section className="p-6 rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Code2 size={18} className="text-accent" /> Skills
                </h2>
                <button
                  onClick={() => setEditOpen(true)}
                  className="text-xs font-mono text-accent hover:underline"
                >
                  Edit
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {skillsList.map((skill, idx) => (
                  <span
                    key={`${skill}-${idx}`}
                    className="px-3 py-1 rounded-full text-xs font-mono bg-accent/10 text-accent border border-accent/20"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>

            {/* Interests */}
            <section className="p-6 rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] space-y-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Sparkles size={18} className="text-cyan-500" /> Interests
              </h2>
              <div className="flex flex-wrap gap-2">
                {interestsList.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="px-3 py-1 rounded-full text-xs font-mono border border-border-light dark:border-border-dark opacity-80"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </section>

            {/* Contact & Social Links */}
            <section className="p-6 rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] space-y-3">
              <h2 className="font-display text-lg font-semibold">Contact & Links</h2>
              <div className="space-y-2.5 text-xs font-mono">
                <div className="flex items-center gap-2 opacity-80 break-all">
                  <Mail size={14} className="text-accent shrink-0" />
                  <span>{user?.email}</span>
                </div>
                {form.phone && (
                  <div className="flex items-center gap-2 opacity-80">
                    <Phone size={14} className="text-accent shrink-0" />
                    <span>{form.phone}</span>
                  </div>
                )}
                {form.linkedin && (
                  <a
                    href={form.linkedin.startsWith('http') ? form.linkedin : `https://${form.linkedin}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-accent hover:underline break-all"
                  >
                    <Globe size={14} className="shrink-0" /> LinkedIn Profile ↗
                  </a>
                )}
                {form.github && (
                  <a
                    href={form.github.startsWith('http') ? form.github : `https://${form.github}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-accent hover:underline break-all"
                  >
                    <Code2 size={14} className="shrink-0" /> GitHub Profile ↗
                  </a>
                )}
                {form.portfolio && (
                  <a
                    href={form.portfolio.startsWith('http') ? form.portfolio : `https://${form.portfolio}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-accent hover:underline break-all"
                  >
                    <ExternalLink size={14} className="shrink-0" /> Portfolio ↗
                  </a>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <AnimatePresence>
        {editOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.form
              onSubmit={handleSaveProfile}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-bg-light dark:bg-[#1A1A1E] border border-border-light dark:border-border-dark rounded-3xl p-6 md:p-8 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-border-light dark:border-border-dark pb-3">
                <h2 className="font-display text-xl font-semibold">Edit Student Profile</h2>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X size={18} />
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-mono">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Student ID / USN</label>
                  <input
                    type="text"
                    value={form.studentId}
                    onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Profile Headline</label>
                <input
                  type="text"
                  value={form.headline}
                  onChange={(e) => setForm({ ...form, headline: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">About / Summary</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Department</label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Semester</label>
                  <input
                    type="text"
                    value={form.semester}
                    onChange={(e) => setForm({ ...form, semester: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">CGPA / Year</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="8.8"
                      value={form.cgpa}
                      onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                    />
                    <input
                      type="text"
                      placeholder="2027"
                      value={form.graduationYear}
                      onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Skills (Comma separated)</label>
                <input
                  type="text"
                  value={form.skillsText}
                  onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Interests (Comma separated)</label>
                <input
                  type="text"
                  value={form.interestsText}
                  onChange={(e) => setForm({ ...form, interestsText: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">LinkedIn URL</label>
                  <input
                    type="text"
                    placeholder="https://linkedin.com/in/..."
                    value={form.linkedin}
                    onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">GitHub URL</label>
                  <input
                    type="text"
                    placeholder="https://github.com/..."
                    value={form.github}
                    onChange={(e) => setForm({ ...form, github: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase opacity-60 mb-1">Portfolio URL</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={form.portfolio}
                    onChange={(e) => setForm({ ...form, portfolio: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border-light dark:border-border-dark">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-5 py-2 rounded-full border border-border-light dark:border-border-dark text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-full bg-accent text-white text-xs font-mono font-semibold flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50"
                >
                  {saving && <RefreshCw size={13} className="animate-spin" />}
                  Save Profile
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};

export default StudentProfile;
