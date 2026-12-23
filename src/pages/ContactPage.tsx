import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Clock,
  Home,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from 'lucide-react';
import { CLUB_CONTACT_INFO, IMAGES } from '../data/clubData';
import { ContactSubmission, Language, PageId, SiteContentConfig } from '../types';
import { ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';
import {
  NoticeBanner,
  StaggerGrid,
  StaggerItem,
  tactileTap,
} from '../components/MotionPrimitives';
import {
  CopyButton,
  OrbitalLoader,
  SpotlightSurface,
} from '../components/UiMoments';

interface ContactPageProps {
  language: Language;
  siteContent?: SiteContentConfig;
  onNavigate: (page: PageId) => void;
  onSubmitContact: (submission: Omit<ContactSubmission, 'id' | 'submittedAt'>) => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  language,
  siteContent,
  onNavigate,
  onSubmitContact,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isAr = language === 'ar';
  const contactLocation = siteContent?.contactLocation || CLUB_CONTACT_INFO.location;
  const contactHours = siteContent?.contactHours || CLUB_CONTACT_INFO.hours;
  const contactPhone = siteContent?.contactPhone || CLUB_CONTACT_INFO.phone;
  const contactEmail = siteContent?.contactEmail || CLUB_CONTACT_INFO.email;
  const clubSlogan =
    (isAr ? siteContent?.footerSlogan.ar : siteContent?.footerSlogan.en) ||
    (isAr ? 'نصنع الحاضر... ونترك إرث المستقبل' : 'Shaping the Present... Leaving Future Legacy');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError(
        isAr
          ? 'يرجى تعبئة الاسم والبريد الإلكتروني ونص الرسالة.'
          : 'Please complete your name, email address, and message.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }
    setError('');
    setSubmitting(true);
    onSubmitContact({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim() || (isAr ? 'استفسار عام' : 'General Inquiry'),
      message: message.trim(),
    });
    window.setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    }, 240);
  };

  const contactBannerSrc = siteContent?.media?.contactBannerImage || IMAGES.clubBuilding;
  const clubTitle =
    (isAr ? siteContent?.branding?.clubName?.ar : siteContent?.branding?.clubName?.en) ||
    (isAr ? 'نادي إرث' : 'Erth Club');

  return (
    <div className="pb-10">
      {/* Subpage Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-sky-400/25">
        <SafeImage
          src={contactBannerSrc}
          alt={isAr ? 'تواصل مع نادي إرث' : 'Contact Erth Club'}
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
            <span className="text-[#38bdf8] font-semibold">{isAr ? 'تواصل معنا' : 'Contact Us'}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-xl border border-sky-300/25 text-[#fb923c] flex items-center justify-center shadow-[0_6px_18px_rgba(2,19,39,0.5)]">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {isAr ? 'تواصل معنا' : 'Contact Us'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-0.5">
                {isAr
                  ? 'يسعد فريق نادي إرث باستقبال استفساراتكم ومقترحاتكم وشراكاتكم'
                  : 'Erth Club welcomes your questions, ideas, and community partnerships'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Club Identity Card + Erth Crest + Contact Info */}
          <div className="lg:col-span-5 rounded-2xl erth-glass p-6 flex flex-col justify-between space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 pb-6 border-b border-sky-900/10 dark:border-sky-300/18">
              <ErthLogo size="xl" />
              <div className="text-center sm:text-start">
                <h2 className="font-display font-extrabold text-2xl text-[#08203a] dark:text-white">
                  {clubTitle}
                </h2>
                <p className="text-sm font-semibold text-[#f97316] dark:text-[#fb923c] mt-1">
                  {clubSlogan}
                </p>
                <p className="text-xs text-slate-600 dark:text-sky-50/80 mt-2 leading-relaxed">
                  {isAr
                    ? 'نسعد بزيارتكم في مقر النادي بدار الشباب مراكب قدور أو تواصلكم المباشر عبر قنوات الاتصال الرسمية.'
                    : 'Visit our headquarters at Dar El Chebab Marakeb Kaddour or reach out directly through our official channels.'}
                </p>
              </div>
            </div>

            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm" staggerDelay={0.045}>
              <StaggerItem>
                <SpotlightSurface
                  spotlightColor="rgba(249, 115, 22, 0.14)"
                  className="h-full rounded-xl erth-glass-subtle erth-interactive-card p-4 flex items-start gap-3"
                >
                  <MapPin className="relative z-10 w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                  <div className="relative z-10">
                    <div className="font-display font-bold text-[#08203a] dark:text-white">
                      {isAr ? 'الموقع' : 'Location'}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-sky-50/80 mt-1">
                      {isAr ? contactLocation.ar : contactLocation.en}
                    </div>
                  </div>
                </SpotlightSurface>
              </StaggerItem>

              <StaggerItem>
                <SpotlightSurface
                  spotlightColor="rgba(56, 189, 248, 0.14)"
                  className="h-full rounded-xl erth-glass-subtle erth-interactive-card p-4 flex items-start gap-3"
                >
                  <Clock className="relative z-10 w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                  <div className="relative z-10">
                    <div className="font-display font-bold text-[#08203a] dark:text-white">
                      {isAr ? 'ساعات العمل' : 'Working Hours'}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-sky-50/80 mt-1 tabular-nums">
                      {isAr ? contactHours.ar : contactHours.en}
                    </div>
                  </div>
                </SpotlightSurface>
              </StaggerItem>

              <StaggerItem>
                <SpotlightSurface
                  spotlightColor="rgba(249, 115, 22, 0.14)"
                  className="h-full rounded-xl erth-glass-subtle erth-interactive-card p-4 flex items-start justify-between gap-2"
                >
                  <div className="relative z-10 flex items-start gap-3 min-w-0">
                    <Phone className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-[#08203a] dark:text-white">
                        {isAr ? 'الهاتف' : 'Phone'}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-sky-50/80 mt-1 font-mono tabular-nums truncate" dir="ltr">
                        {contactPhone}
                      </div>
                    </div>
                  </div>
                  <CopyButton
                    value={contactPhone}
                    labelCopy={isAr ? 'نسخ' : 'Copy'}
                    labelCopied={isAr ? 'تم' : 'Copied'}
                    className="relative z-10 shrink-0"
                  />
                </SpotlightSurface>
              </StaggerItem>

              <StaggerItem>
                <SpotlightSurface
                  spotlightColor="rgba(56, 189, 248, 0.14)"
                  className="h-full rounded-xl erth-glass-subtle erth-interactive-card p-4 flex items-start justify-between gap-2"
                >
                  <div className="relative z-10 flex items-start gap-3 min-w-0">
                    <Mail className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-[#08203a] dark:text-white">
                        {isAr ? 'البريد الإلكتروني' : 'Email'}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-sky-50/80 mt-1 font-mono truncate">
                        {contactEmail}
                      </div>
                    </div>
                  </div>
                  <CopyButton
                    value={contactEmail}
                    labelCopy={isAr ? 'نسخ' : 'Copy'}
                    labelCopied={isAr ? 'تم' : 'Copied'}
                    className="relative z-10 shrink-0"
                  />
                </SpotlightSurface>
              </StaggerItem>
            </StaggerGrid>

            <div className="rounded-xl overflow-hidden border border-sky-900/15 dark:border-sky-300/20 h-44 relative">
              <SafeImage
                src={contactBannerSrc}
                alt={isAr ? 'مقر نادي إرث' : 'Erth Club Headquarters'}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#021327]/85 via-transparent to-transparent flex items-end p-4">
                <span className="text-xs font-semibold text-white">
                  {isAr ? contactLocation.ar : contactLocation.en}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Contact Form */}
          <div className="lg:col-span-7 rounded-2xl erth-glass p-6 sm:p-8">
            <h2 className="font-display font-bold text-xl text-[#08203a] dark:text-white mb-1">
              {isAr ? 'أرسل لنا رسالة' : 'Send Us a Message'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-sky-100/75 mb-6">
              {isAr
                ? 'سيقوم فريق العلاقات العامة بالرد عليك خلال 24 ساعة عمل.'
                : 'Our communications team will respond within 24 business hours.'}
            </p>

            <NoticeBanner show={submitted} variant="success" className="mb-6">
              {isAr
                ? 'تم استلام رسالتك بنجاح! شكراً لتواصلك مع نادي إرث.'
                : 'Your message has been received! Thank you for contacting Erth Club.'}
            </NoticeBanner>

            <NoticeBanner show={Boolean(error)} variant="error" className="mb-5">
              {error}
            </NoticeBanner>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'الاسم الكامل' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isAr ? 'أدخل اسمك الكامل' : 'Enter your full name'}
                    className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'الموضوع' : 'Subject'}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={isAr ? 'استفسار عن العضوية / شراكة / اقتراح' : 'Membership inquiry / Partnership / Suggestion'}
                  className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50">
                    {isAr ? 'نص الرسالة' : 'Message'}
                  </label>
                  <span className="text-[11px] text-slate-400 dark:text-sky-200/60 tabular-nums">
                    {message.length} {isAr ? 'حرف' : 'chars'}
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={isAr ? 'اكتب رسالتك هنا...' : 'Write your message here...'}
                  className="w-full p-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                />
              </div>

              <motion.button
                type="submit"
                disabled={submitting}
                whileTap={submitting ? undefined : tactileTap}
                className="px-7 py-3 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white font-bold text-sm inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(249,115,22,0.4)] transition-all cursor-pointer disabled:opacity-80"
              >
                {submitting ? (
                  <>
                    <OrbitalLoader size={17} />
                    <span>{isAr ? 'جارٍ الإرسال...' : 'Sending...'}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>{isAr ? 'إرسال الرسالة' : 'Send Message'}</span>
                  </>
                )}
              </motion.button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
