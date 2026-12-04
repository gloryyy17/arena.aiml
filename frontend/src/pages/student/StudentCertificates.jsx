import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Download,
  FileDown,
  Copy,
  Check,
  RefreshCw,
  Clock,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import CertificateCard from '../../components/CertificateCard';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../api/axios';
import { studentNavItems } from '../../utils/studentNav';
import { exportElementAsPng } from '../../utils/exportImage';

const StudentCertificates = () => {
  const { user } = useAuth();
  const [certificates, setCertificates] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [selectedCert, setSelectedCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const certPreviewRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [certRes, regRes] = await Promise.all([
        api.get('/certificates/my-certificates').catch(() => ({ data: { certificates: [] } })),
        api.get('/registrations/my-registrations').catch(() => ({ data: { registrations: [] } })),
      ]);
      const certs = certRes.data?.certificates || [];
      setCertificates(certs);
      setRegistrations(regRes.data?.registrations || []);
      if (certs.length > 0) {
        setSelectedCert(certs[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDownloadPng = async (cert) => {
    if (!certPreviewRef.current || !cert) return;
    setDownloadingPng(true);
    setStatusMsg('');
    try {
      const slug = (cert.eventName || cert.event?.title || 'Event').replace(/\s+/g, '_');
      await exportElementAsPng(certPreviewRef.current, `Certificate_${slug}.png`, {
        scale: 2,
        backgroundColor: '#FFFFFF',
      });
      setStatusMsg('Certificate PNG downloaded!');
      setTimeout(() => setStatusMsg(''), 3000);
    } catch {
      setStatusMsg('PNG export failed. Try Download PDF.');
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleDownloadPdf = async (cert) => {
    if (!cert) return;
    setDownloadingPdf(true);
    setStatusMsg('');
    try {
      const res = await api.post(
        '/certificates/batch-pdf',
        {
          participants: [
            {
              participantName: cert.participantName || user?.name || 'Student',
              verificationId: cert.verificationId,
              citation: cert.citation,
            },
          ],
          eventName: cert.eventName || cert.event?.title || 'College Event',
          certificateType: cert.certificateType || 'Participation',
          organizerName: cert.organizerName || 'Faculty Coordinator',
          hodName: cert.hodName || 'Dr. Animesh Tayal',
        },
        { responseType: 'blob' }
      );
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = (cert.eventName || cert.event?.title || 'Event').replace(/[^a-zA-Z0-9_-]+/g, '_');
      link.href = url;
      link.download = `Certificate_${slug}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      setStatusMsg('Certificate PDF downloaded!');
      setTimeout(() => setStatusMsg(''), 3000);
    } catch (err) {
      setStatusMsg(getErrorMessage(err, 'Failed to download PDF.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleCopy = (verificationId) => {
    navigator.clipboard.writeText(verificationId);
    setCopiedId(verificationId);
    setTimeout(() => setCopiedId(''), 2000);
  };

  const confirmedRegsWithoutCert = registrations.filter(
    (reg) =>
      reg.registrationStatus === 'confirmed' &&
      !certificates.some(
        (c) =>
          (c.event?._id || c.eventId || c.event) === reg.event?._id ||
          c.eventName?.toLowerCase() === reg.event?.title?.toLowerCase()
      )
  );

  return (
    <DashboardLayout navItems={studentNavItems}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-accent bg-accent/10 px-3 py-1 rounded-full mb-2">
            <Award size={14} /> Verified Credentials
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold">My Certificates</h1>
          <p className="text-xs opacity-60">
            View, verify, and download your official S.B. Jain Institute & AURON certificates.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="px-4 py-2 rounded-full border border-border-light dark:border-border-dark bg-white dark:bg-[#1A1A1E] text-xs font-mono hover:border-accent hover:text-accent transition-colors flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> REFRESH
        </button>
      </div>

      {statusMsg && (
        <div className="mb-6 p-3.5 rounded-2xl bg-accent/10 border border-accent/20 text-accent text-xs font-mono flex items-center gap-2">
          <Check size={15} /> {statusMsg}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-mono text-xs opacity-60">Loading your certificates...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {certificates.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Earned Certificate List */}
              <div className="lg:col-span-4 space-y-3">
                <h2 className="text-xs font-mono uppercase tracking-wider opacity-60">
                  Earned Certificates ({certificates.length})
                </h2>
                {certificates.map((cert) => {
                  const active = selectedCert?._id === cert._id;
                  return (
                    <button
                      key={cert._id || cert.verificationId}
                      onClick={() => setSelectedCert(cert)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all ${
                        active
                          ? 'border-accent bg-accent/10 shadow-sm'
                          : 'border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] hover:border-accent/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold">
                          {cert.certificateType || 'Participation'}
                        </span>
                        <span className="font-mono text-[10px] opacity-50">
                          {cert.issuedAt
                            ? new Date(cert.issuedAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '2026'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold truncate">
                        {cert.eventName || cert.event?.title || 'College Event'}
                      </h3>
                      <p className="font-mono text-[11px] opacity-60 mt-1 truncate">
                        ID: {cert.verificationId}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Live Certificate Preview & Download */}
              {selectedCert && (
                <div className="lg:col-span-8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <ShieldCheck size={15} className="text-emerald-500" />
                      <span>Verification ID:</span>
                      <span className="font-bold text-accent">{selectedCert.verificationId}</span>
                      <button
                        onClick={() => handleCopy(selectedCert.verificationId)}
                        className="p-1.5 rounded-lg border border-border-light dark:border-border-dark hover:border-accent"
                        title="Copy Verification ID"
                      >
                        {copiedId === selectedCert.verificationId ? (
                          <Check size={12} className="text-emerald-500" />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDownloadPng(selectedCert)}
                        disabled={downloadingPng}
                        className="px-4 py-2 rounded-full bg-accent text-white text-xs font-mono font-medium hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                      >
                        {downloadingPng ? <RefreshCw size={13} className="animate-spin" /> : <Download size={13} />}
                        Download PNG
                      </button>
                      <button
                        onClick={() => handleDownloadPdf(selectedCert)}
                        disabled={downloadingPdf}
                        className="px-4 py-2 rounded-full border border-accent text-accent text-xs font-mono font-medium hover:bg-accent/10 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {downloadingPdf ? <RefreshCw size={13} className="animate-spin" /> : <FileDown size={13} />}
                        Download PDF
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto pb-2">
                    <CertificateCard
                      ref={certPreviewRef}
                      participantName={selectedCert.participantName || user?.name}
                      eventName={selectedCert.eventName || selectedCert.event?.title}
                      certificateType={selectedCert.certificateType || 'Participation'}
                      organizerName={selectedCert.organizerName || 'Faculty Coordinator'}
                      hodName={selectedCert.hodName || 'Dr. Animesh Tayal'}
                      citation={selectedCert.citation}
                      verificationId={selectedCert.verificationId}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-10 text-center rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] space-y-3">
              <Award size={42} className="mx-auto text-accent opacity-50" />
              <h2 className="font-display text-xl font-semibold">No Certificates Issued Yet</h2>
              <p className="text-xs opacity-65 max-w-md mx-auto leading-relaxed">
                Once you attend a registered event and your faculty coordinator issues certificates, they will appear here with instant PNG/PDF download and verification IDs.
              </p>
              <div className="pt-2">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-accent text-white text-xs font-medium hover:opacity-90 transition-opacity"
                >
                  Browse Events →
                </Link>
              </div>
            </div>
          )}

          {/* Pending Certificates from Confirmed Registrations */}
          {confirmedRegsWithoutCert.length > 0 && (
            <div className="space-y-3 pt-2">
              <h2 className="text-xs font-mono uppercase tracking-wider opacity-60 flex items-center gap-1.5">
                <Clock size={13} className="text-amber-500" /> Registered Events (Certificate Pending Issuance)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {confirmedRegsWithoutCert.map((reg) => (
                  <div
                    key={reg._id}
                    className="p-4 rounded-2xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold truncate">
                        {reg.event?.title || 'Event'}
                      </h3>
                      <p className="text-xs opacity-60 font-mono">
                        {reg.event?.venue} •{' '}
                        {reg.attended ? 'Attended — Awaiting Certificate' : 'Registered • Pending Attendance'}
                      </p>
                    </div>
                    {reg.event?._id && (
                      <Link
                        to={`/events/${reg.event._id}`}
                        className="px-3 py-1.5 rounded-full border border-border-light dark:border-border-dark text-xs font-mono hover:border-accent hover:text-accent transition-colors shrink-0 flex items-center gap-1"
                      >
                        View <ExternalLink size={11} />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentCertificates;
