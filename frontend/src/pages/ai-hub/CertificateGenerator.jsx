import { useState, useEffect, useRef } from 'react';
import {
  Award,
  Sparkles,
  Download,
  Printer,
  Copy,
  Check,
  RefreshCw,
  Sliders,
  CheckCircle2,
  AlertCircle,
  FileDown,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import CertificateCard, { CERTIFICATE_TYPES } from '../../components/CertificateCard';
import api, { getErrorMessage } from '../../api/axios';
import { exportElementAsPng } from '../../utils/exportImage';

const navItems = [
  { label: '← AI Hub', to: '/ai-hub' },
  { label: 'Certificate Studio', to: '/ai-hub/certificate' },
  { label: 'Poster Studio', to: '/ai-hub/poster' },
  { label: 'Event Copy', to: '/ai-hub/description' },
  { label: 'Email Studio', to: '/ai-hub/email' },
  { label: 'Feedback', to: '/ai-hub/feedback' },
];

const CertificateGenerator = () => {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [loadingEvents, setLoadingEvents] = useState(false);

  const [form, setForm] = useState({
    participantName: 'Aarav Sharma',
    eventName: 'Dance Smash 2026',
    certificateType: 'Participation',
    organizerName: 'Faculty Coordinator',
    hodName: 'Dr. Animesh Tayal',
    citation: '',
    customCitation: false,
    verificationId: 'CERT-SBJ-AIML-7842',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  });

  // Batch Generation State
  const [batchMode, setBatchMode] = useState(false);
  const [batchNames, setBatchNames] = useState('Aarav Sharma\nRohan Verma\nSneha Patel\nVikram Aditya');
  const [batchIndex, setBatchIndex] = useState(0);

  const [loadingAi, setLoadingAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const certificateRef = useRef(null);
  const batchPrintRef = useRef(null);

  useEffect(() => {
    setLoadingEvents(true);
    api.get('/events/my-events')
      .then((res) => {
        const evs = res.data.events || [];
        setEvents(evs);
        if (evs.length > 0) {
          const first = evs[0];
          setSelectedEventId(first._id);
          setForm((prev) => ({
            ...prev,
            eventName: first.title,
            organizerName: first.createdBy?.name || 'Department Faculty Coordinator',
          }));
        }
      })
      .catch((err) => {
        console.warn('Could not load faculty events for certificates', err);
      })
      .finally(() => setLoadingEvents(false));
  }, []);

  const handleEventSelect = (e) => {
    const evId = e.target.value;
    setSelectedEventId(evId);
    const ev = events.find((item) => item._id === evId);
    if (ev) {
      setForm((prev) => ({
        ...prev,
        eventName: ev.title,
        organizerName: ev.createdBy?.name || 'Faculty Coordinator',
      }));
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const parsedBatchNames = batchNames
    .split('\n')
    .map((n) => n.trim())
    .filter(Boolean);

  const handleBatchSelect = (idx) => {
    setBatchIndex(idx);
    if (parsedBatchNames[idx]) {
      setForm((prev) => ({ ...prev, participantName: parsedBatchNames[idx] }));
    }
  };

  const handleGenerateAiCitation = async () => {
    setLoadingAi(true);
    setErrorMsg('');
    try {
      const res = await api.post('/certificates/ai-citation', {
        participantName: form.participantName,
        eventName: form.eventName,
        certificateType: form.certificateType,
      });
      if (res.data.citation) {
        setForm((prev) => ({
          ...prev,
          citation: res.data.citation,
          customCitation: true,
        }));
        setSuccessMsg('AI Citation generated successfully!');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Failed to generate AI citation.'));
    } finally {
      setLoadingAi(false);
    }
  };

  const handleIssueCertificate = async () => {
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const payload = {
        participantName: form.participantName,
        eventName: form.eventName,
        certificateType: form.certificateType,
        citation: form.citation || undefined,
        organizerName: form.organizerName,
        hodName: form.hodName,
        eventId: selectedEventId || undefined,
      };
      const res = await api.post('/certificates/generate', payload);
      if (res.data.certificate) {
        setForm((prev) => ({
          ...prev,
          verificationId: res.data.certificate.verificationId,
        }));
        setSuccessMsg(`Certificate recorded! Verification ID: ${res.data.certificate.verificationId}`);
      }
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Failed to save certificate.'));
    } finally {
      setSaving(false);
    }
  };

  // Print ONLY the certificate(s) (1 certificate per page in batch mode)
  const handlePrint = () => {
    const targetNode = batchMode ? batchPrintRef.current : certificateRef.current;
    if (!targetNode) return;

    const printWindow = window.open('', '_blank', 'width=1200,height=850');
    if (!printWindow) {
      window.print();
      return;
    }

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((s) => s.outerHTML)
      .join('\n');

    const bodyContent = batchMode ? targetNode.innerHTML : `<div class="certificate-print-page">${targetNode.outerHTML}</div>`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${batchMode ? `Batch Certificates - ${form.eventName}` : `Certificate - ${form.participantName}`}</title>
          ${styles}
          <style>
            @page { size: A4 landscape; margin: 0; }
            html, body { margin: 0; padding: 0; background: #FFFFFF; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .certificate-print-page {
              width: 100vw;
              height: 100vh;
              display: flex;
              justify-content: center;
              align-items: center;
              page-break-after: always;
              break-after: page;
            }
            .certificate-print-page:last-child {
              page-break-after: auto;
              break-after: auto;
            }
          </style>
        </head>
        <body>
          ${bodyContent}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.focus();
                window.print();
                window.close();
              }, 450);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Download single certificate PNG
  const handleDownloadImage = async () => {
    const certElement = certificateRef.current;
    if (!certElement) return;

    setDownloadingPng(true);
    setErrorMsg('');
    try {
      const participantSlug = (form.participantName || 'Student').replace(/\s+/g, '_');
      const eventSlug = (form.eventName || 'Event').replace(/\s+/g, '_');
      await exportElementAsPng(certElement, `Certificate_${participantSlug}_${eventSlug}.png`, {
        scale: 2,
        backgroundColor: '#FFFFFF',
      });
      setSuccessMsg('Certificate PNG downloaded successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Certificate PNG download error:', err);
      setErrorMsg('PNG export failed in this browser. Try Download PDF instead.');
    } finally {
      setDownloadingPng(false);
    }
  };

  // Download PDF (Single or Batch: strictly 1 certificate per page, ONLY certificates)
  const handleDownloadPDF = async (isBatch = false) => {
    const names = isBatch ? parsedBatchNames : [form.participantName];
    if (names.length === 0 || !names[0]) {
      setErrorMsg('Please enter at least one participant name.');
      return;
    }

    setDownloadingPdf(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const participants = names.map((name, idx) => ({
        participantName: name,
        verificationId: isBatch
          ? `CERT-SBJ-${String(idx + 1).padStart(2, '0')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
          : form.verificationId,
        citation: isBatch && !form.customCitation ? undefined : form.citation || undefined,
      }));

      const res = await api.post(
        '/certificates/batch-pdf',
        {
          participants,
          eventName: form.eventName,
          certificateType: form.certificateType,
          organizerName: form.organizerName,
          hodName: form.hodName,
        },
        { responseType: 'blob' }
      );

      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const eventSlug = (form.eventName || 'Event').replace(/[^a-zA-Z0-9_-]+/g, '_');
      link.href = url;
      link.download = isBatch
        ? `Batch_Certificates_${eventSlug}.pdf`
        : `Certificate_${(form.participantName || 'Student').replace(/[^a-zA-Z0-9_-]+/g, '_')}_${eventSlug}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setSuccessMsg(
        isBatch
          ? `Downloaded batch PDF with ${names.length} certificates (1 certificate per page)!`
          : 'Certificate PDF downloaded successfully!'
      );
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Failed to generate certificate PDF.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleCopyLink = () => {
    const verifyUrl = `${window.location.origin}/verify/${form.verificationId}`;
    navigator.clipboard.writeText(verifyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <DashboardLayout navItems={navItems}>
      {/* Header (Hidden on Ctrl+P) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 print:hidden">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-accent bg-accent/10 px-3 py-1 rounded-full mb-2">
            <Award size={14} /> AI Certificate Generation Module
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold">Institutional Certificate Generator</h1>
          <p className="text-sm opacity-60">
            Generate verifiable, high-resolution certificates matching the S.B. Jain Institute & AURON official format.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {batchMode ? (
            <button
              onClick={() => handleDownloadPDF(true)}
              disabled={downloadingPdf || parsedBatchNames.length === 0}
              className="px-4 py-2 rounded-full bg-accent text-white text-xs font-mono font-medium hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-md disabled:opacity-50"
            >
              {downloadingPdf ? <RefreshCw size={14} className="animate-spin" /> : <FileDown size={14} />}
              Download Batch PDF ({parsedBatchNames.length} • 1/Page)
            </button>
          ) : (
            <>
              <button
                onClick={handleDownloadImage}
                disabled={downloadingPng}
                className="px-4 py-2 rounded-full bg-accent text-white text-xs font-mono font-medium hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-md disabled:opacity-50"
              >
                {downloadingPng ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
                Download PNG
              </button>
              <button
                onClick={() => handleDownloadPDF(false)}
                disabled={downloadingPdf}
                className="px-4 py-2 rounded-full border border-accent text-accent text-xs font-mono font-medium hover:bg-accent/10 transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                {downloadingPdf ? <RefreshCw size={14} className="animate-spin" /> : <FileDown size={14} />}
                Download PDF
              </button>
            </>
          )}
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-full border border-border-light dark:border-border-dark text-xs font-mono opacity-80 hover:opacity-100 transition-opacity flex items-center gap-1.5"
          >
            <Printer size={14} /> {batchMode ? 'Print All (1/Page)' : 'Print'}
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs mb-6 flex items-center gap-2 font-mono print:hidden">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs mb-6 flex items-center gap-2 font-mono print:hidden">
          <AlertCircle size={16} /> {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 print:block">
        {/* Left Form Controls Column (Hidden on Ctrl+P) */}
        <div className="lg:col-span-5 space-y-6 print:hidden">
          <div className="p-6 rounded-3xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-[#1A1A1E] space-y-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Sliders size={18} className="text-accent" /> Certificate Details
              </h2>
              <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 p-1 rounded-full text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setBatchMode(false)}
                  className={`px-3 py-1 rounded-full transition-colors ${!batchMode ? 'bg-accent text-white font-medium' : 'opacity-60'}`}
                >
                  Single
                </button>
                <button
                  type="button"
                  onClick={() => setBatchMode(true)}
                  className={`px-3 py-1 rounded-full transition-colors ${batchMode ? 'bg-accent text-white font-medium' : 'opacity-60'}`}
                >
                  Batch
                </button>
              </div>
            </div>

            {/* Event Selection Dropdown */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-mono uppercase tracking-wider opacity-60">
                  Load from My Events
                </label>
                {loadingEvents && <span className="text-[10px] font-mono text-accent">Loading events...</span>}
              </div>
              <select
                value={selectedEventId}
                onChange={handleEventSelect}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent transition-colors"
              >
                <option value="">-- Select Event Draft / Approved --</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title} ({ev.category}) • {ev.status?.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Certificate Type */}
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider opacity-60 mb-1.5">
                Certificate Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CERTIFICATE_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, certificateType: t.id }))}
                    className={`py-2 px-3 rounded-xl border text-xs font-mono text-center transition-all ${
                      form.certificateType === t.id
                        ? 'border-accent bg-accent/10 text-accent font-bold shadow-sm'
                        : 'border-border-light dark:border-border-dark bg-white dark:bg-[#242429] opacity-70 hover:opacity-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Single Participant or Batch Mode */}
            {!batchMode ? (
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider opacity-60 mb-1.5">
                  Participant Full Name *
                </label>
                <input
                  type="text"
                  name="participantName"
                  value={form.participantName}
                  onChange={handleInputChange}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent transition-colors font-medium"
                />
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider opacity-60">
                    Batch Participant Names (One per line)
                  </label>
                  <span className="text-[11px] font-mono opacity-50">{parsedBatchNames.length} students</span>
                </div>
                <textarea
                  rows={4}
                  value={batchNames}
                  onChange={(e) => setBatchNames(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent transition-colors font-mono"
                  placeholder="Aarav Sharma&#10;Rohan Verma&#10;Sneha Patel"
                />

                {/* Batch Name Selector Chips */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {parsedBatchNames.map((name, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleBatchSelect(idx)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all ${
                        batchIndex === idx && form.participantName === name
                          ? 'bg-accent text-white font-bold'
                          : 'bg-black/5 dark:bg-white/5 opacity-70 hover:opacity-100'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] opacity-60 mt-2">
                  Click <strong>Download Batch PDF</strong> above to export a multi-page PDF with strictly 1 certificate per page.
                </p>
              </div>
            )}

            {/* Event Name */}
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider opacity-60 mb-1.5">
                Event Name *
              </label>
              <input
                type="text"
                name="eventName"
                value={form.eventName}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent transition-colors"
              />
            </div>

            {/* Signatures & HOD */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider opacity-60 mb-1.5">
                  Organizer Name / Title
                </label>
                <input
                  type="text"
                  name="organizerName"
                  value={form.organizerName}
                  onChange={handleInputChange}
                  placeholder="e.g. Faculty Coordinator"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider opacity-60 mb-1.5">
                  Head of Department
                </label>
                <input
                  type="text"
                  name="hodName"
                  value={form.hodName}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent transition-colors"
                />
              </div>
            </div>

            {/* AI Citation Generator */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-mono uppercase tracking-wider opacity-60">
                  Certificate Commendation Body
                </label>
                <button
                  type="button"
                  onClick={handleGenerateAiCitation}
                  disabled={loadingAi}
                  className="text-xs font-mono text-accent hover:underline flex items-center gap-1 disabled:opacity-50"
                >
                  {loadingAi ? <RefreshCw size={12} className="animate-spin" /> : <Sparkles size={12} />}
                  Enhance with AI
                </button>
              </div>
              <textarea
                name="citation"
                rows={2}
                value={
                  form.citation ||
                  `WE GIVE THIS CERTIFICATE BECAUSE ${form.participantName.toUpperCase()} HAS PARTICIPATED IN ${form.eventName.toUpperCase()} THAT WE ORGANIZE.`
                }
                onChange={(e) => setForm((prev) => ({ ...prev, citation: e.target.value, customCitation: true }))}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#242429] outline-none focus:border-accent transition-colors leading-relaxed font-mono uppercase"
              />
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={handleIssueCertificate}
                disabled={saving}
                className="flex-1 py-3 px-4 rounded-xl bg-accent text-white text-xs font-mono font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
              >
                {saving ? <RefreshCw size={14} className="animate-spin" /> : <Award size={14} />}
                Issue & Record Certificate
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="p-3 rounded-xl border border-border-light dark:border-border-dark hover:border-accent text-xs font-mono flex items-center gap-1.5 transition-colors"
                title="Copy Public Verification Link"
              >
                {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
              </button>
            </div>
          </div>
        </div>

        {/* Right Preview Column */}
        <div className={`lg:col-span-7 space-y-4 ${batchMode ? 'print:hidden' : ''}`}>
          <div className="flex items-center justify-between px-1 print:hidden">
            <span className="text-xs font-mono uppercase tracking-wider opacity-60">
              Live Preview {batchMode ? `(${form.participantName})` : ''}
            </span>
            <span className="text-xs font-mono text-accent">
              ID: {form.verificationId}
            </span>
          </div>

          <div className="overflow-x-auto pb-4 print:overflow-visible print:pb-0">
            <div className="print:certificate-print-page">
              <CertificateCard
                ref={certificateRef}
                participantName={form.participantName}
                eventName={form.eventName}
                certificateType={form.certificateType}
                organizerName={form.organizerName}
                hodName={form.hodName}
                citation={form.citation}
                verificationId={form.verificationId}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Hidden Print-Only Container for Batch Mode (1 certificate per page on Ctrl+P or Print All) */}
      {batchMode && (
        <div ref={batchPrintRef} className="hidden print:block">
          {parsedBatchNames.map((name, idx) => (
            <div key={`${name}-${idx}`} className="certificate-print-page">
              <CertificateCard
                participantName={name}
                eventName={form.eventName}
                certificateType={form.certificateType}
                organizerName={form.organizerName}
                hodName={form.hodName}
                citation={form.customCitation ? form.citation : ''}
                verificationId={`CERT-SBJ-${String(idx + 1).padStart(2, '0')}-${form.verificationId.slice(-4)}`}
              />
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default CertificateGenerator;
