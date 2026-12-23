import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Home,
  MapPin,
  Users,
} from 'lucide-react';
import { IMAGES } from '../data/clubData';
import { ClubEvent, Language, PageId } from '../types';
import { SafeImage } from '../components/SafeImage';
import {
  NoticeBanner,
  StaggerGrid,
  StaggerItem,
  tactileTap,
} from '../components/MotionPrimitives';
import {
  LikeBurstButton,
  OdometerCounter,
  SpotlightSurface,
  StrokeCheckmark,
  TideProgressBar,
} from '../components/UiMoments';

interface EventsPageProps {
  language: Language;
  events: ClubEvent[];
  registeredEventIds: string[];
  onRegisterEvent: (eventId: string) => void;
  onNavigate: (page: PageId) => void;
}

export const EventsPage: React.FC<EventsPageProps> = ({
  language,
  events,
  registeredEventIds,
  onRegisterEvent,
  onNavigate,
}) => {
  const [confirmEventName, setConfirmEventName] = useState<string | null>(null);
  const [interestedIds, setInterestedIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('erth_liked_events_v1');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const isAr = language === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const toggleInterest = (eventId: string) => {
    setInterestedIds((prev) => {
      const next = prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId];
      try {
        window.localStorage.setItem('erth_liked_events_v1', JSON.stringify(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const handleRegister = (evt: ClubEvent) => {
    onRegisterEvent(evt.id);
    setConfirmEventName(isAr ? evt.title.ar : evt.title.en);
    window.setTimeout(() => setConfirmEventName(null), 4000);
  };

  return (
    <div className="pb-10">
      {/* Subpage Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-sky-400/25">
        <SafeImage
          src={IMAGES.campEvent}
          alt={isAr ? 'فعاليات نادي إرث' : 'Erth Club Events'}
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[#021327]/96 via-[#052344]/80 to-[#083562]/40'
              : 'bg-gradient-to-r from-[#021327]/96 via-[#052344]/80 to-[#083562]/40'
          }`}
        />

        <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-sky-100/80 mb-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{isAr ? 'الرئيسية' : 'Home'}</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#38bdf8] font-semibold">{isAr ? 'الفعاليات' : 'Events'}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-xl border border-sky-300/25 text-[#fb923c] flex items-center justify-center shadow-[0_6px_18px_rgba(2,19,39,0.5)]">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {isAr ? 'الفعاليات القادمة' : 'Upcoming Events'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-0.5">
                {isAr
                  ? 'المخيمات والملتقيات والأمسيات الحوارية المفتوحة لأعضاء وزوار نادي إرث'
                  : 'Camps, forums, and dialogue evenings open to Erth Club members and guests'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        <NoticeBanner show={Boolean(confirmEventName)} variant="success">
          {confirmEventName && (
            <span>
              {isAr
                ? `تم تأكيد حجز مقعدك في "${confirmEventName}" بنجاح.`
                : `Your seat for "${confirmEventName}" has been reserved!`}
            </span>
          )}
        </NoticeBanner>

        {events.length === 0 ? (
          <div className="rounded-2xl erth-glass p-12 text-center flex flex-col items-center gap-4">
            <Calendar className="w-10 h-10 text-[#f97316] dark:text-[#fb923c]" />
            <div className="space-y-1 max-w-md">
              <h2 className="font-display font-bold text-xl text-[#08203a] dark:text-white">
                {isAr ? 'لا توجد فعاليات قادمة معلنة حالياً' : 'No Upcoming Events Scheduled'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-sky-100/80">
                {isAr
                  ? 'سيتم نشر الملتقيات والفعاليات الجديدة فور الإعلان عنها من إدارة النادي.'
                  : 'New camps and dialogue forums will appear here once announced by the club.'}
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => onNavigate('activities')}
              className="px-6 py-2.5 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_22px_rgba(249,115,22,0.4)] inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{isAr ? 'تصفح الأنشطة' : 'Explore Activities'}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        ) : (
          <StaggerGrid className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {events.map((evt) => {
              const isRegistered = registeredEventIds.includes(evt.id);
              const remainingSeats = Math.max(0, evt.seatsLeft - (isRegistered ? 1 : 0));
              const estimatedTotal = Math.max(remainingSeats + 12, 40);
              const isInterested = interestedIds.includes(evt.id);
              return (
                <StaggerItem key={evt.id}>
                  <SpotlightSurface
                    spotlightColor="rgba(249, 115, 22, 0.14)"
                    className="group h-full rounded-2xl erth-glass erth-interactive-card overflow-hidden flex flex-col justify-between"
                  >
                    <div className="relative z-10">
                      <div className="relative h-52 bg-[#03172e] overflow-hidden">
                        <SafeImage
                          src={evt.image}
                          alt={isAr ? evt.title.ar : evt.title.en}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#021327]/85 via-transparent to-transparent" />
                        <div
                          className={`absolute top-4 ${
                            isAr ? 'left-4' : 'right-4'
                          } rounded-xl bg-[#f97316] text-white px-3.5 py-2 text-center shadow-lg border border-white/20 tabular-nums`}
                        >
                          <div className="text-xl font-extrabold leading-none">{evt.day}</div>
                          <div className="text-xs font-semibold mt-0.5">
                            {isAr ? evt.month.ar : evt.month.en}
                          </div>
                          <div className="text-[10px] opacity-90">{evt.year}</div>
                        </div>
                      </div>

                      <div className="p-6 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-bold text-[#0284c7] dark:text-[#38bdf8]">
                            {isAr ? evt.category.ar : evt.category.en}
                          </div>
                          <LikeBurstButton
                            active={isInterested}
                            label={isInterested ? (isAr ? 'مهتم' : 'Saved') : isAr ? 'اهتمام' : 'Save'}
                            onToggle={() => toggleInterest(evt.id)}
                          />
                        </div>
                        <h2 className="font-display font-bold text-xl text-[#08203a] dark:text-white">
                          {isAr ? evt.title.ar : evt.title.en}
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-sky-50/80 leading-relaxed">
                          {isAr ? evt.description.ar : evt.description.en}
                        </p>

                        <div className="pt-2 space-y-2 text-xs text-slate-500 dark:text-sky-100/70">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0" />
                            <span>{isAr ? evt.location.ar : evt.location.en}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0" />
                            <span className="tabular-nums">{isAr ? evt.time.ar : evt.time.en}</span>
                          </div>
                          <div className="space-y-1.5 pt-0.5">
                            <div className="flex items-center justify-between gap-2 tabular-nums">
                              <span className="inline-flex items-center gap-2">
                                <Users className="w-4 h-4 text-[#0284c7] dark:text-[#38bdf8] shrink-0" />
                                <span>{isAr ? 'المقاعد المتبقية:' : 'Seats remaining:'}</span>
                              </span>
                              <span className="font-bold text-[#08203a] dark:text-white">
                                <OdometerCounter value={remainingSeats} />
                              </span>
                            </div>
                            <TideProgressBar
                              value={Math.max(4, estimatedTotal - remainingSeats)}
                              max={estimatedTotal}
                              heightClass="h-1.5"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 px-6 pb-6">
                      <motion.button
                        type="button"
                        whileTap={isRegistered ? undefined : tactileTap}
                        disabled={isRegistered}
                        onClick={() => handleRegister(evt)}
                        className={`w-full py-3 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          isRegistered
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 cursor-default'
                            : 'bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white shadow-[0_8px_24px_rgba(249,115,22,0.4)]'
                        }`}
                      >
                        {isRegistered && (
                          <StrokeCheckmark checked size={17} className="bg-emerald-600 border-emerald-600" />
                        )}
                        <span>
                          {isRegistered
                            ? isAr
                              ? 'تم تأكيد تسجيلك'
                              : 'Seat Reserved'
                            : isAr
                              ? 'سجل الآن'
                              : 'Register Now'}
                        </span>
                        {!isRegistered && <ArrowIcon className="w-4 h-4" />}
                      </motion.button>
                    </div>
                  </SpotlightSurface>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )}
      </div>
    </div>
  );
};
