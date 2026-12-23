import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CreditCard,
  Download,
  Printer,
  Share2,
  User,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ERTH_LOGO_PATH } from '../data/clubData';
import { AccountRole, Language } from '../types';
import { AvatarIllustration } from './ErthLogo';
import { GlassModal, tactileTap } from './MotionPrimitives';

export interface MembershipCardData {
  fullName: string;
  membershipNumber: string;
  role: AccountRole;
  joinedDate: string;
  email: string;
  phone?: string;
  gender: 'male' | 'female';
  avatarDataUrl?: string;
}

interface MembershipCardProps {
  language: Language;
  data: MembershipCardData;
  compact?: boolean;
  onOpenModal?: () => void;
}

export function getRoleDisplayLabel(role: AccountRole, isAr: boolean): string {
  if (role === 'admin') {
    return isAr ? 'مدير الموقع' : 'Site Manager';
  }
  if (role === 'supervisor') {
    return isAr ? 'منظم نشاط' : 'Activity Organizer';
  }
  return isAr ? 'عضو' : 'Member';
}

function buildQrMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const placeFinder = (row0: number, col0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[row0 + r][col0 + c] = isBorder || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (Math.abs(hash) % 10) < 5;
    }
  }

  return grid;
}

export const MembershipCardVisual: React.FC<MembershipCardProps> = ({
  language,
  data,
  compact = false,
  onOpenModal,
}) => {
  const isAr = language === 'ar';
  const roleLabel = getRoleDisplayLabel(data.role, isAr);
  const qrMatrix = useMemo(
    () => buildQrMatrix(`${data.membershipNumber}|${data.email}|${data.role}`),
    [data.membershipNumber, data.email, data.role]
  );

  return (
    <div
      onClick={onOpenModal}
      role={onOpenModal ? 'button' : undefined}
      tabIndex={onOpenModal ? 0 : undefined}
      onKeyDown={
        onOpenModal
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenModal();
              }
            }
          : undefined
      }
      className={`relative overflow-hidden rounded-2xl border border-sky-300/25 bg-gradient-to-br from-[#06274e] via-[#041d3c] to-[#021124] text-white shadow-[0_22px_50px_rgba(2,14,32,0.65),inset_0_1px_0_rgba(255,255,255,0.2)] ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
      } ${onOpenModal ? 'cursor-pointer transition-transform duration-200 hover:-translate-y-0.5' : ''}`}
    >
      {/* Subtle geometric background sheen and orange bottom corner ribbon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-sky-400/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-[#f97316]/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 ${
          isAr ? 'left-0 rounded-tr-[64px]' : 'right-0 rounded-tl-[64px]'
        } w-40 h-5 bg-gradient-to-l from-[#f97316] to-[#fb923c] opacity-90`}
      />

      {/* Top Row: Card Title & Club Identity */}
      <div className="relative z-10 flex items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="font-display font-extrabold text-lg sm:text-xl text-[#fb923c]">
            {isAr ? 'بطاقة عضوية' : 'Membership Card'}
          </div>
          <div className="text-[11px] font-mono tracking-[0.2em] uppercase text-sky-200/80">
            MEMBERSHIP CARD
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-end">
          <div className="leading-tight">
            <div className="font-display font-bold text-sm sm:text-base text-white">
              {isAr ? 'نادي إرث' : 'Erth Club'}
            </div>
            <div className="text-[11px] font-semibold text-[#fb923c]">
              {isAr ? 'إبداع . تواصل . أثر' : 'Create . Connect . Impact'}
            </div>
          </div>
          <img
            src={ERTH_LOGO_PATH}
            alt="Erth Club"
            referrerPolicy="no-referrer"
            className="w-[66px] h-11 object-contain shrink-0"
          />
        </div>
      </div>

      {/* Middle Row: Info Fields + Circular Personal Photo */}
      <div className="relative z-10 mt-5 flex flex-col sm:flex-row items-center justify-between gap-6">
        {/* Details List */}
        <div className="w-full sm:flex-1 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sky-100/80 shrink-0">
              <User className="w-4 h-4 text-[#fb923c]" />
              <span className="text-xs font-semibold">{isAr ? 'الاسم' : 'Name'}</span>
            </div>
            <span className="font-display font-bold text-white truncate">
              {data.fullName}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sky-100/80 shrink-0">
              <CreditCard className="w-4 h-4 text-[#fb923c]" />
              <span className="text-xs font-semibold">
                {isAr ? 'رقم العضوية' : 'Member ID'}
              </span>
            </div>
            <span className="font-mono font-bold text-sky-100 tabular-nums">
              {data.membershipNumber}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sky-100/80 shrink-0">
              <Users className="w-4 h-4 text-[#fb923c]" />
              <span className="text-xs font-semibold">
                {isAr ? 'صفة الحساب' : 'Account Role'}
              </span>
            </div>
            <span className="font-bold text-[#fb923c]">{roleLabel}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sky-100/80 shrink-0">
              <Calendar className="w-4 h-4 text-[#fb923c]" />
              <span className="text-xs font-semibold">
                {isAr ? 'تاريخ الانضمام' : 'Joined Date'}
              </span>
            </div>
            <span className="font-mono font-semibold text-sky-100/95 tabular-nums">
              {data.joinedDate}
            </span>
          </div>
        </div>

        {/* Circular Photo with Luminous Orange Ring */}
        <div className="shrink-0 flex flex-col items-center">
          <div className="p-1 rounded-full bg-gradient-to-tr from-[#f97316] via-[#fb923c] to-[#38bdf8] shadow-[0_0_26px_rgba(249,115,22,0.45)]">
            <AvatarIllustration
              name={data.fullName}
              gender={data.gender}
              avatarUrl={data.avatarDataUrl}
              size="lg"
              className="w-24 h-24 sm:w-28 sm:h-28 border-2 border-[#041d38]"
            />
          </div>
        </div>
      </div>

      {/* Bottom Row: Slogan + Crisp SVG QR */}
      <div className="relative z-10 mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
        <div>
          <div className="font-display font-extrabold text-sm sm:text-base text-[#fb923c]">
            {isAr ? 'معاً .. نصنع فرقاً' : 'Together .. We Make a Difference'}
          </div>
          <div className="text-[11px] sm:text-xs text-sky-100/80 mt-0.5">
            {isAr
              ? 'كن جزءاً من رحلة الإبداع والتغيير في نادي إرث'
              : 'Be part of the journey of creativity and positive impact'}
          </div>
        </div>

        <div className="shrink-0 bg-white p-1.5 rounded-lg shadow-md">
          <svg
            viewBox="0 0 21 21"
            className="w-12 h-12 sm:w-14 sm:h-14 text-[#03172e]"
            aria-label="Membership QR"
          >
            {qrMatrix.map((row, r) =>
              row.map((filled, c) =>
                filled ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c}
                    y={r}
                    width={1}
                    height={1}
                    fill="currentColor"
                  />
                ) : null
              )
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};

interface MembershipCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  data: MembershipCardData;
}

export const MembershipCardModal: React.FC<MembershipCardModalProps> = ({
  isOpen,
  onClose,
  language,
  data,
}) => {
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const isAr = language === 'ar';
  const roleLabel = getRoleDisplayLabel(data.role, isAr);

  const flashMsg = (msg: string) => {
    setActionMsg(msg);
    window.setTimeout(() => setActionMsg(null), 2600);
  };

  const handleDownloadCard = async () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 600;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Deep ocean navy background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 1000, 600);
      bgGrad.addColorStop(0, '#072a52');
      bgGrad.addColorStop(0.55, '#041d3c');
      bgGrad.addColorStop(1, '#021022');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1000, 600);

      // Border frame
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, 964, 564);

      // Orange bottom accent stripe
      ctx.fillStyle = '#f97316';
      ctx.fillRect(18, 562, 260, 20);

      // Header text
      ctx.fillStyle = '#fb923c';
      ctx.font = 'bold 34px Cairo, Tajawal, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(isAr ? 'بطاقة عضوية' : 'Membership Card', 56, 78);

      ctx.fillStyle = 'rgba(186, 230, 253, 0.8)';
      ctx.font = '600 16px monospace';
      ctx.fillText('MEMBERSHIP CARD', 56, 106);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px Cairo, Tajawal, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(isAr ? 'نادي إرث' : 'Erth Club', 944, 78);

      ctx.fillStyle = '#fb923c';
      ctx.font = '600 16px Cairo, Tajawal, sans-serif';
      ctx.fillText(isAr ? 'إبداع . تواصل . أثر' : 'Create . Connect . Impact', 944, 106);

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(56, 134);
      ctx.lineTo(944, 134);
      ctx.stroke();

      // Avatar circle
      const cx = 810;
      const cy = 300;
      const radius = 104;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f97316';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#083562';
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      if (data.avatarDataUrl) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const scale = Math.max((radius * 2) / img.width, (radius * 2) / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = data.avatarDataUrl!;
        });
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 64px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(data.fullName.charAt(0).toUpperCase() || 'E', cx, cy);
      }
      ctx.restore();

      // Member fields
      ctx.textBaseline = 'alphabetic';
      const rows = [
        { label: isAr ? 'الاسم:' : 'Name:', value: data.fullName, color: '#ffffff' },
        { label: isAr ? 'رقم العضوية:' : 'Member ID:', value: data.membershipNumber, color: '#e0f2fe' },
        { label: isAr ? 'صفة الحساب:' : 'Role:', value: roleLabel, color: '#fb923c' },
        { label: isAr ? 'تاريخ الانضمام:' : 'Joined Date:', value: data.joinedDate, color: '#e0f2fe' },
      ];

      rows.forEach((row, idx) => {
        const y = 215 + idx * 58;
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.8)';
        ctx.font = '600 20px Cairo, Tajawal, sans-serif';
        ctx.fillText(row.label, 650, y);

        ctx.textAlign = 'left';
        ctx.fillStyle = row.color;
        ctx.font = 'bold 24px Cairo, Tajawal, sans-serif';
        ctx.fillText(row.value, 56, y);
      });

      // Footer slogan
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fb923c';
      ctx.font = 'bold 24px Cairo, Tajawal, sans-serif';
      ctx.fillText(isAr ? 'معاً .. نصنع فرقاً' : 'Together .. We Make a Difference', 944, 515);

      ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
      ctx.font = '500 17px Cairo, Tajawal, sans-serif';
      ctx.fillText(
        isAr ? 'المنصة الرسمية لنادي إرث الشبابي' : 'Official Erth Youth Club Platform',
        944,
        546
      );

      // QR badge on bottom left
      const matrix = buildQrMatrix(`${data.membershipNumber}|${data.email}|${data.role}`);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(56, 464, 92, 92);
      ctx.fillStyle = '#03172e';
      const cell = 80 / 21;
      matrix.forEach((r, ri) =>
        r.forEach((cellOn, ci) => {
          if (cellOn) {
            ctx.fillRect(62 + ci * cell, 470 + ri * cell, Math.ceil(cell), Math.ceil(cell));
          }
        })
      );

      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `erth-membership-${data.membershipNumber}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      flashMsg(isAr ? 'تم تحميل بطاقة العضوية بنجاح.' : 'Membership card downloaded.');
    } catch {
      flashMsg(isAr ? 'تعذر تحميل البطاقة حالياً.' : 'Unable to download card right now.');
    }
  };

  const handlePrintCard = () => {
    document.body.classList.add('erth-printing-card');
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove('erth-printing-card');
    }, 500);
  };

  const handleShareCard = async () => {
    const shareText = isAr
      ? `بطاقة عضوية نادي إرث\nالاسم: ${data.fullName}\nرقم العضوية: ${data.membershipNumber}\nالصفة: ${roleLabel}\nتاريخ الانضمام: ${data.joinedDate}`
      : `Erth Club Membership Card\nName: ${data.fullName}\nID: ${data.membershipNumber}\nRole: ${roleLabel}\nJoined: ${data.joinedDate}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: isAr ? 'بطاقة عضوية نادي إرث' : 'Erth Club Membership Card',
          text: shareText,
        });
        flashMsg(isAr ? 'تمت مشاركة البطاقة.' : 'Card shared.');
        return;
      } catch {
        // Fallback to clipboard if user cancels or share fails
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      flashMsg(isAr ? 'تم نسخ بيانات البطاقة للمشاركة.' : 'Card details copied to share.');
    } catch {
      flashMsg(isAr ? 'تعذر نسخ بيانات البطاقة.' : 'Unable to copy card details.');
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      ariaLabel={isAr ? 'بطاقة العضوية' : 'Membership Card'}
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3 gap-3">
          <div className="flex items-center gap-2.5">
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/70 dark:bg-white/5 hover:border-[#f97316] text-xs font-bold text-[#08203a] dark:text-sky-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isAr ? (
                <ArrowRight className="w-3.5 h-3.5 text-[#f97316]" />
              ) : (
                <ArrowLeft className="w-3.5 h-3.5 text-[#f97316]" />
              )}
              <span>{isAr ? 'رجوع' : 'Back'}</span>
            </motion.button>
            <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
              {isAr ? 'بطاقة العضوية' : 'Membership Card'}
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

        <div id="erth-printable-membership-card">
          <MembershipCardVisual language={language} data={data} />
        </div>

        {actionMsg && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/35 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{actionMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={handleDownloadCard}
            className="h-11 px-4 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs sm:text-sm font-bold shadow-[0_6px_20px_rgba(249,115,22,0.4)] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تحميل البطاقة' : 'Download Card'}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={handlePrintCard}
            className="h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/60 dark:bg-white/5 hover:border-[#38bdf8] text-[#08203a] dark:text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0 text-[#38bdf8]" />
            <span>{isAr ? 'طباعة البطاقة' : 'Print Card'}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={handleShareCard}
            className="h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/60 dark:bg-white/5 hover:border-[#38bdf8] text-[#08203a] dark:text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4 shrink-0 text-[#fb923c]" />
            <span>{isAr ? 'مشاركة البطاقة' : 'Share Card'}</span>
          </motion.button>
        </div>
      </div>
    </GlassModal>
  );
};
