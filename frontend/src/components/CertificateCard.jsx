import { forwardRef } from 'react';

export const CERTIFICATE_TYPES = [
  { id: 'Participation', label: 'Participation', subtitle: 'OF PARTICIPATION' },
  { id: 'Excellence', label: 'Excellence', subtitle: 'OF EXCELLENCE' },
  { id: 'Appreciation', label: 'Appreciation', subtitle: 'OF APPRECIATION' },
  { id: 'Winner', label: 'Prize Winner', subtitle: 'OF ACHIEVEMENT' },
];

const CertificateCard = forwardRef(
  (
    {
      participantName = 'Name of Participant',
      eventName = 'College Event',
      certificateType = 'Participation',
      organizerName = 'Faculty Coordinator',
      hodName = 'Dr. Animesh Tayal',
      citation = '',
      verificationId = 'CERT-SBJ-AIML-7842',
      className = '',
    },
    ref
  ) => {
    const typeObj =
      CERTIFICATE_TYPES.find((t) => t.id === certificateType) || CERTIFICATE_TYPES[0];

    const bodyCitation =
      citation ||
      `WE GIVE THIS CERTIFICATE BECAUSE ${(participantName || 'PARTICIPANT').toUpperCase()} HAS PARTICIPATED IN ${(eventName || 'EVENT').toUpperCase()} THAT WE ORGANIZE.`;

    return (
      <div
        ref={ref}
        className={`w-[740px] h-[520px] bg-white text-gray-900 rounded-none shadow-2xl relative overflow-hidden flex flex-col justify-between select-none mx-auto border border-gray-200 ${className}`}
        style={{
          fontFamily: "'Inter', sans-serif",
          background: '#FFFFFF',
        }}
      >
        {/* TOP ACCENT BAR: Royal Blue Top Header Strip */}
        <div className="w-full h-4 bg-[#1E2B60] relative">
          <div
            className="absolute top-0 right-1/4 w-32 h-full bg-[#182352]"
            style={{ clipPath: 'polygon(15% 0, 100% 0, 85% 100%, 0% 100%)' }}
          />
        </div>

        {/* HEADER ROW: Logos */}
        <div className="px-10 pt-5 flex items-center justify-between">
          {/* Left Logo: S.B. Jain Institute */}
          <div className="flex items-center gap-2.5">
            <div className="w-12 h-12 rounded-full border-2 border-emerald-600/40 p-1 flex items-center justify-center bg-white shadow-sm">
              <svg viewBox="0 0 100 100" className="w-full h-full text-emerald-600">
                <circle cx="50" cy="50" r="44" fill="none" stroke="#059669" strokeWidth="6" strokeDasharray="6 3" />
                <path d="M30 65 L50 25 L70 65 Z" fill="#1E3A8A" />
                <circle cx="50" cy="48" r="10" fill="#059669" />
                <path d="M25 72 Q50 82 75 72" fill="none" stroke="#059669" strokeWidth="4" />
              </svg>
            </div>
            <div className="leading-tight">
              <p className="font-sans font-black text-[17px] tracking-tight text-[#1E3A8A] flex items-center gap-1">
                <span className="text-[#059669]">S.B.</span> Jain
              </p>
              <p className="font-sans font-semibold text-[13px] tracking-wider text-[#1E3A8A]">
                Institute
              </p>
              <p className="text-[6.5px] tracking-widest text-gray-400 uppercase font-mono mt-0.5">
                Technology • Management • Research
              </p>
            </div>
          </div>

          {/* Right Logo: AURON Artificial Intelligence */}
          <div className="flex items-center gap-2.5">
            <div className="text-right leading-tight">
              <p className="font-sans font-black text-[17px] tracking-wider text-[#1E3A8A]">
                AURON
              </p>
              <p className="text-[6.5px] font-mono tracking-widest text-gray-500 uppercase">
                Artificial Intelligence
              </p>
            </div>
            <div className="w-12 h-12 rounded-full border-2 border-[#1E3A8A]/30 p-1 flex items-center justify-center bg-white shadow-sm">
              <svg viewBox="0 0 100 100" className="w-full h-full text-[#1E3A8A]">
                <circle cx="50" cy="50" r="44" fill="none" stroke="#1E3A8A" strokeWidth="4" />
                <path d="M50 18 L24 78 L38 78 L50 48 L62 78 L76 78 Z" fill="#1E3A8A" />
                <circle cx="50" cy="30" r="4" fill="#0284C7" />
                <circle cx="34" cy="62" r="3" fill="#0284C7" />
                <circle cx="66" cy="62" r="3" fill="#0284C7" />
                <line x1="34" y1="62" x2="66" y2="62" stroke="#0284C7" strokeWidth="2" />
              </svg>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="px-10 text-center flex-1 flex flex-col justify-center my-auto -mt-1">
          <h1
            className="text-[44px] font-black tracking-[0.08em] text-[#0F172A] uppercase leading-none"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            CERTIFICATE
          </h1>

          <p className="text-[14px] font-bold tracking-[0.35em] text-[#1E293B] uppercase mt-1">
            {typeObj.subtitle}
          </p>

          <p className="text-[10px] tracking-[0.25em] text-gray-500 uppercase font-semibold mt-4">
            WE ARE PROUDLY PRESENT THIS TO
          </p>

          <div className="my-1.5">
            <span
              className="text-[46px] text-[#253B80] font-normal leading-tight select-all inline-block"
              style={{
                fontFamily: "'Great Vibes', 'Dancing Script', cursive",
              }}
            >
              {participantName || 'Name of Participant'}
            </span>
          </div>

          <p className="text-[10px] font-semibold text-gray-600 max-w-[540px] mx-auto leading-relaxed tracking-wider uppercase px-4">
            {bodyCitation}
          </p>
        </div>

        {/* SIGNATURES & MEDAL ROW */}
        <div className="px-14 pb-8 relative z-20 flex items-end justify-between">
          {/* Left Signature: Organizer */}
          <div className="text-center w-48">
            <div className="w-40 border-b border-gray-900 mx-auto mb-1.5" />
            <p className="font-bold text-[13px] text-gray-900 font-sans tracking-tight leading-none">
              ({organizerName || 'Name of the Organizer'})
            </p>
            <p className="text-[11px] font-serif italic text-gray-600 font-medium tracking-wide mt-0.5">
              Organizer
            </p>
          </div>

          {/* Center: Golden Medal with Ribbon */}
          <div className="relative -mb-1 flex flex-col items-center">
            <div className="w-16 h-20 relative flex items-center justify-center">
              <div
                className="absolute bottom-0 left-2.5 w-4 h-9 bg-[#B91C1C] shadow-md"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
                  transform: 'rotate(14deg)',
                }}
              />
              <div
                className="absolute bottom-0 right-2.5 w-4 h-9 bg-[#991B1B] shadow-md"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
                  transform: 'rotate(-14deg)',
                }}
              />

              <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#D97706] via-[#FBBF24] to-[#F59E0B] shadow-lg border border-[#FDE68A] flex items-center justify-center relative z-10">
                <div className="w-11 h-11 rounded-full border border-dashed border-[#78350F]/40 flex items-center justify-center bg-gradient-to-b from-[#FDE047] to-[#D97706]">
                  <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#78350F] fill-current opacity-80">
                    <path d="M12 2l2.4 4.8 5.3.8-3.8 3.7.9 5.3L12 16.1l-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" />
                  </svg>
                </div>
              </div>
            </div>
            <span className="text-[7px] font-mono tracking-tighter text-gray-400 mt-0.5">
              {verificationId}
            </span>
          </div>

          {/* Right Signature: Head Of Department */}
          <div className="text-center w-48">
            <div className="w-40 border-b border-gray-900 mx-auto mb-1.5" />
            <p className="font-bold text-[13px] text-gray-900 font-sans tracking-tight leading-none">
              {hodName || 'Dr. Animesh Tayal'}
            </p>
            <p className="text-[11px] font-serif italic text-gray-600 font-medium tracking-wide mt-0.5">
              Head Of Department
            </p>
          </div>
        </div>

        {/* FOOTER GRAPHICS: Magenta Wedge + Deep Navy Angular Polygon Bar */}
        <div className="relative w-full h-8 overflow-hidden z-10">
          <div
            className="absolute bottom-0 left-0 w-36 h-full bg-[#E11D48]"
            style={{
              clipPath: 'polygon(0 0, 80% 0, 100% 100%, 0 100%)',
            }}
          />
          <div
            className="absolute bottom-0 left-24 right-0 h-full bg-[#1E2B60]"
            style={{
              clipPath: 'polygon(6% 0, 100% 0, 100% 100%, 0% 100%)',
            }}
          />
          <div
            className="absolute bottom-0 right-0 w-12 h-2 bg-[#E11D48]"
            style={{
              clipPath: 'polygon(40% 0, 100% 0, 100% 100%, 0 100%)',
            }}
          />
        </div>
      </div>
    );
  }
);

CertificateCard.displayName = 'CertificateCard';

export default CertificateCard;
