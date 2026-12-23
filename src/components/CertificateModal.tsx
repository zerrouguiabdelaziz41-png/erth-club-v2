import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Bike,
  BookOpen,
  Brain,
  Brush,
  Calendar,
  Camera,
  Check,
  Compass,
  Cpu,
  Download,
  Feather,
  Globe,
  Handshake,
  Heart,
  Laptop,
  Leaf,
  MapPin,
  Megaphone,
  MessageSquare,
  Mic,
  Palette,
  Printer,
  Recycle,
  Shield,
  ShieldCheck,
  Sparkles,
  Sprout,
  Tent,
  Trophy,
  Users,
  Video,
  Flag,
  Code2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ERTH_LOGO_PATH } from '../data/clubData';
import { AccountRole, BilingualText, ClubActivity, Language } from '../types';
import { GlassModal, tactileTap } from './MotionPrimitives';
import { getRoleDisplayLabel } from './MembershipCard';

export const DEFAULT_CLUB_DIRECTOR_NAME = 'ABDELAZIZ ZERROUGUI';

export interface ParticipationCertificate {
  id: string;
  certificateNumber: string;
  holderName: string;
  holderEmail?: string;
  holderUserId?: string;
  role: AccountRole;
  activityId?: string;
  activityTitle: BilingualText;
  activityIconName?: ClubActivity['iconName'];
  dateRange: string;
  location: BilingualText;
  issuedDate: string;
  kind: 'participation' | 'organization';
  directorName?: string;
  supervisorName?: string;
  verified: boolean;
}

function getActivitySealIcon(iconName?: ClubActivity['iconName']) {
  const cls = 'w-7 h-7 text-[#041d3c]';
  switch (iconName) {
    case 'users':
      return <Users className={cls} />;
    case 'message':
      return <MessageSquare className={cls} />;
    case 'brain':
      return <Brain className={cls} />;
    case 'heart':
      return <Heart className={cls} />;
    case 'leaf':
      return <Leaf className={cls} />;
    case 'camera':
      return <Camera className={cls} />;
    case 'compass':
      return <Compass className={cls} />;
    case 'palette':
      return <Palette className={cls} />;
    case 'trophy':
      return <Trophy className={cls} />;
    case 'laptop':
      return <Laptop className={cls} />;
    case 'handshake':
      return <Handshake className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'brush':
      return <Brush className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'feather':
      return <Feather className={cls} />;
    case 'activity':
      return <Activity className={cls} />;
    case 'bike':
      return <Bike className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'code':
      return <Code2 className={cls} />;
    case 'cpu':
      return <Cpu className={cls} />;
    case 'recycle':
      return <Recycle className={cls} />;
    case 'sprout':
      return <Sprout className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    case 'mic':
      return <Mic className={cls} />;
    case 'video':
      return <Video className={cls} />;
    case 'megaphone':
      return <Megaphone className={cls} />;
    case 'tent':
      return <Tent className={cls} />;
    case 'flag':
      return <Flag className={cls} />;
    case 'book':
    default:
      return <BookOpen className={cls} />;
  }
}

export function downloadCertificatePng(
  certificate: ParticipationCertificate,
  isAr: boolean
): boolean {
  try {
    const isOrg = certificate.kind === 'organization';
    const roleLabel = getRoleDisplayLabel(certificate.role, isAr);
    const directorName = certificate.directorName?.trim() || DEFAULT_CLUB_DIRECTOR_NAME;
    const supervisorName = !isOrg ? certificate.supervisorName?.trim() : undefined;

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 840;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const grad = ctx.createLinearGradient(0, 0, 1200, 840);
    grad.addColorStop(0, '#072a52');
    grad.addColorStop(0.55, '#041d3c');
    grad.addColorStop(1, '#021022');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 840);

    // Outer & inner decorative borders
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, 1152, 792);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, 1116, 756);

    // Top club header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 26px Cairo, Tajawal, sans-serif';
    ctx.fillText(
      isAr ? 'نادي إرث الشبابي — سوق أهراس' : 'ERTH YOUTH CLUB — SOUK AHRAS',
      600,
      108
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px Cairo, Tajawal, sans-serif';
    ctx.fillText(
      isOrg
        ? isAr
          ? 'شهادة تقدير لمنظم النشاط'
          : 'CERTIFICATE OF APPRECIATION'
        : isAr
          ? 'شهادة مشاركة وتقدير'
          : 'CERTIFICATE OF PARTICIPATION',
      600,
      178
    );

    ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.font = '500 22px Cairo, Tajawal, sans-serif';
    ctx.fillText(
      isAr
        ? 'يُسَرّ نادي إرث منح هذه الشهادة إلى:'
        : 'Erth Youth Club proudly presents this certificate to:',
      600,
      244
    );

    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 44px Cairo, Tajawal, sans-serif';
    ctx.fillText(certificate.holderName, 600, 314);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 20px Cairo, Tajawal, sans-serif';
    ctx.fillText(roleLabel, 600, 356);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '500 23px Cairo, Tajawal, sans-serif';
    ctx.fillText(
      isOrg
        ? isAr
          ? 'تقديراً لجهوده المتميزة في تنظيم وإنجاح نشاط:'
          : 'in appreciation of outstanding leadership in organizing:'
        : isAr
          ? 'تقديراً لمشاركته الفاعلة والتزامه في نشاط:'
          : 'in recognition of active participation in:',
      600,
      416
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Cairo, Tajawal, sans-serif';
    ctx.fillText(
      isAr ? certificate.activityTitle.ar : certificate.activityTitle.en,
      600,
      474
    );

    ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
    ctx.font = '500 20px Cairo, Tajawal, sans-serif';
    ctx.fillText(
      `${certificate.dateRange}   •   ${
        isAr ? certificate.location.ar : certificate.location.en
      }`,
      600,
      522
    );

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(110, 580);
    ctx.lineTo(1090, 580);
    ctx.stroke();

    // Left signature: Club Director (ALWAYS present on both participation and appreciation certs)
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 600 28px Georgia, "Brush Script MT", serif';
    ctx.fillText(directorName, 290, 646);

    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(140, 666);
    ctx.lineTo(440, 666);
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 20px Cairo, Tajawal, sans-serif';
    ctx.fillText(isAr ? 'مدير النادي' : 'Club Director', 290, 700);

    // Center ID & date
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`ID: ${certificate.certificateNumber}`, 600, 662);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.font = '500 16px Cairo, sans-serif';
    ctx.fillText(
      `${isAr ? 'تاريخ الإصدار:' : 'Issued:'} ${certificate.issuedDate}`,
      600,
      696
    );

    // Right signature: Activity Supervisor ONLY on participation certificates
    if (!isOrg && supervisorName) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 600 26px Georgia, Cairo, serif';
      ctx.fillText(supervisorName, 910, 646);

      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(760, 666);
      ctx.lineTo(1060, 666);
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 20px Cairo, Tajawal, sans-serif';
      ctx.fillText(isAr ? 'مشرف النشاط' : 'Activity Supervisor', 910, 700);
    }

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `erth-certificate-${certificate.certificateNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  certificate: ParticipationCertificate | null;
  autoPrint?: boolean;
  onAutoPrintHandled?: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  isOpen,
  onClose,
  language,
  certificate,
  autoPrint = false,
  onAutoPrintHandled,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const isAr = language === 'ar';

  useEffect(() => {
    if (!isOpen || !certificate || !autoPrint) return;
    const timer = window.setTimeout(() => {
      document.body.classList.add('erth-printing-certificate');
      window.print();
      window.setTimeout(() => {
        document.body.classList.remove('erth-printing-certificate');
        onAutoPrintHandled?.();
      }, 450);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [isOpen, certificate, autoPrint, onAutoPrintHandled]);

  if (!certificate) return null;

  const isOrg = certificate.kind === 'organization';
  const roleLabel = getRoleDisplayLabel(certificate.role, isAr);
  const directorName = certificate.directorName?.trim() || DEFAULT_CLUB_DIRECTOR_NAME;
  const supervisorName = !isOrg ? certificate.supervisorName?.trim() : undefined;

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleDownloadCertificate = () => {
    const ok = downloadCertificatePng(certificate, isAr);
    flashNotice(
      ok
        ? isAr
          ? 'تم تحميل الشهادة بصيغة PNG بنجاح.'
          : 'Certificate PNG downloaded.'
        : isAr
          ? 'تعذر تحميل الشهادة حالياً.'
          : 'Unable to download certificate.'
    );
  };

  const handlePrint = () => {
    document.body.classList.add('erth-printing-certificate');
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove('erth-printing-certificate');
    }, 500);
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
      ariaLabel={isAr ? 'شهادة المشاركة' : 'Participation Certificate'}
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#f97316]" />
            <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
              {isOrg
                ? isAr
                  ? 'شهادة تقدير لمنظم النشاط'
                  : 'Organizer Appreciation Certificate'
                : isAr
                  ? 'شهادة مشاركة'
                  : 'Participation Certificate'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1.5 rounded-lg hover:bg-sky-950/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Visual Certificate */}
        <div
          id="erth-printable-certificate"
          className="relative overflow-hidden rounded-2xl border-2 border-[#f97316]/60 bg-gradient-to-br from-[#06274e] via-[#041d3c] to-[#021124] p-6 sm:p-10 text-white shadow-[0_24px_60px_rgba(2,14,32,0.65)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-xl border border-sky-300/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#f97316]/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-sky-400/15 blur-3xl"
          />

          <div className="relative z-10 text-center space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="text-start flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#fbbf24] via-[#f59e0b] to-[#d97706] p-0.5 shadow-lg shrink-0 flex items-center justify-center">
                  <div className="w-full h-full rounded-full bg-[#fef3c7] flex items-center justify-center">
                    {getActivitySealIcon(certificate.activityIconName)}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-bold text-emerald-300">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {certificate.verified
                      ? isAr
                        ? 'معتمدة — حضور مؤكد'
                        : 'Verified Attendance'
                      : isAr
                        ? 'صادرة من نادي إرث'
                        : 'Issued by Erth Club'}
                  </span>
                </span>
              </div>
              <img
                src={ERTH_LOGO_PATH}
                alt="Erth Club"
                referrerPolicy="no-referrer"
                className="w-[84px] h-14 object-contain shrink-0"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold tracking-wider uppercase text-[#fb923c]">
                {isAr ? 'نادي إرث الشبابي — دار الشباب مراكب قدور' : 'Erth Youth Club — Souk Ahras'}
              </p>
              <h4 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {isOrg
                  ? isAr
                    ? 'شهادة تقدير لمنظم النشاط'
                    : 'Certificate of Appreciation'
                  : isAr
                    ? 'شهادة مشاركة وتقدير'
                    : 'Certificate of Participation'}
              </h4>
            </div>

            <p className="text-xs sm:text-sm text-sky-100/80">
              {isAr
                ? 'يُسَرّ نادي إرث منح هذه الشهادة إلى:'
                : 'Erth Youth Club proudly certifies that:'}
            </p>

            <div>
              <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#fb923c] px-4 py-2 rounded-xl border border-amber-400/35 bg-white/5 inline-block min-w-[240px]">
                {certificate.holderName}
              </div>
              <div className="text-xs font-bold text-[#38bdf8] mt-1.5">{roleLabel}</div>
            </div>

            <p className="text-xs sm:text-sm text-sky-100/85 max-w-xl mx-auto leading-relaxed">
              {isOrg
                ? isAr
                  ? 'تقديراً لجهوده المتميزة في تنظيم وإنجاح نشاط:'
                  : 'has successfully organized and supervised the following club activity:'
                : isAr
                  ? 'قد شارك بفاعلية والتزام في فعاليات النشاط التالي:'
                  : 'has actively participated in the following club activity:'}
            </p>

            <div className="rounded-xl bg-white/10 border border-white/15 px-5 py-3.5 max-w-lg mx-auto space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#f97316]/25 border border-[#fb923c]/40 text-[11px] font-bold text-[#fed7aa]">
                <span>{isAr ? 'نشاط' : 'Activity'}</span>
              </div>
              <div className="font-display font-bold text-lg text-white">
                {isAr ? certificate.activityTitle.ar : certificate.activityTitle.en}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-sky-100/80 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#38bdf8]" />
                  {certificate.dateRange}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#fb923c]" />
                  {isAr ? certificate.location.ar : certificate.location.en}
                </span>
              </div>
            </div>

            {/* Dynamic Signatures Row:
                - Director signature (`ABDELAZIZ ZERROUGUI` — `مدير النادي`) is ALWAYS shown in crisp white.
                - Activity Supervisor signature (`مشرف النشاط`) is shown ONLY on member Participation certificates (`!isOrg`). */}
            <div className="pt-5 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 items-end gap-5 text-xs">
              <div className="text-center space-y-1">
                <div
                  dir="ltr"
                  className="text-lg font-semibold italic tracking-wide text-white min-h-[28px]"
                  style={{ fontFamily: 'Georgia, "Brush Script MT", cursive' }}
                >
                  {directorName}
                </div>
                <div className="h-px bg-white/55 mx-auto w-44" />
                <div className="font-display font-bold text-white/95">
                  {isAr ? 'مدير النادي' : 'Club Director'}
                </div>
              </div>

              <div className="text-center space-y-0.5">
                <div className="font-mono font-bold text-[#38bdf8]">
                  {certificate.certificateNumber}
                </div>
                <div className="text-sky-100/70 tabular-nums">
                  {isAr ? 'تاريخ الإصدار:' : 'Issued:'} {certificate.issuedDate}
                </div>
              </div>

              {!isOrg && supervisorName ? (
                <div className="text-center space-y-1">
                  <div className="text-base font-semibold italic text-white min-h-[28px]">
                    {supervisorName}
                  </div>
                  <div className="h-px bg-white/55 mx-auto w-44" />
                  <div className="font-display font-bold text-white/95">
                    {isAr ? 'مشرف النشاط' : 'Activity Supervisor'}
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-0.5">
                  <div className="font-display font-bold text-white/90">
                    {isAr ? 'ختم واعتماد النادي' : 'Club Official Seal'}
                  </div>
                  <div className="text-[#fb923c] font-semibold">
                    {isAr ? 'نادي إرث الشبابي' : 'Erth Youth Club'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {notice && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/35 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={handleDownloadCertificate}
            className="h-11 px-4 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs sm:text-sm font-bold shadow-[0_6px_20px_rgba(249,115,22,0.4)] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تحميل الشهادة (PNG)' : 'Download Certificate (PNG)'}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={handlePrint}
            className="h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/60 dark:bg-white/5 hover:border-[#38bdf8] text-[#08203a] dark:text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0 text-[#38bdf8]" />
            <span>{isAr ? 'طباعة الشهادة' : 'Print Certificate'}</span>
          </motion.button>
        </div>
      </div>
    </GlassModal>
  );
};
