import { describe, expect, test } from 'bun:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_ROLE_PERMISSIONS, DEFAULT_SITE_CONTENT } from '../src/data/clubData';
import { AuthUser, SiteContentConfig } from '../src/types';
import {
  discardSiteInterfaceDraft,
  evaluateImageDimensions,
  normalizeSiteContentConfig,
  publishSiteInterfaceConfig,
  restoreSiteInterfaceRevision,
  saveSiteInterfaceDraft,
} from '../src/services/clubDomain';
import { SiteInterfaceManagerPanel } from '../src/components/SiteInterfaceManagerPanel';
import { SiteBrandingProvider } from '../src/components/SiteBrandingContext';
import { HomePage } from '../src/pages/HomePage';

function makeTestUser(role: AuthUser['role'], email: string): AuthUser {
  return {
    id: `usr-${role}-test`,
    email,
    fullName: `Test ${role}`,
    passwordHash: 'test-hash',
    passwordSalt: 'test-salt',
    authStatus: 'active',
    role,
    membershipStatus: 'approved',
    createdAt: '2026/01/01',
    updatedAt: '2026/01/01',
  };
}

describe('Site Interface Management — RBAC, Draft Isolation, Revisions & Render', () => {
  const adminUser = makeTestUser('admin', 'admin@erth.test');
  const organizerUser = makeTestUser('organizer', 'organizer@erth.test');
  const memberUser = makeTestUser('member', 'member@erth.test');

  test('blocks non-admin roles (member, organizer, null) from saving, publishing, discarding, or restoring', () => {
    const initialSlice = {
      published: normalizeSiteContentConfig(DEFAULT_SITE_CONTENT),
      draft: null,
      history: [],
    };
    const mutated = {
      ...initialSlice.published,
      heroEyebrow: { ar: 'محاولة اختراق', en: 'Unauthorized Edit' },
    };

    for (const actor of [memberUser, organizerUser, null]) {
      const saveRes = saveSiteInterfaceDraft({
        actingUser: actor,
        rolePermissions: DEFAULT_ROLE_PERMISSIONS,
        state: initialSlice,
        nextDraft: mutated,
      });
      expect(saveRes.ok).toBe(false);
      expect(saveRes.nextState.draft).toBeNull();

      const pubRes = publishSiteInterfaceConfig({
        actingUser: actor,
        rolePermissions: DEFAULT_ROLE_PERMISSIONS,
        state: initialSlice,
        configToPublish: mutated,
      });
      expect(pubRes.ok).toBe(false);
      expect(pubRes.nextState.published.heroEyebrow.ar).toBe(
        DEFAULT_SITE_CONTENT.heroEyebrow.ar
      );

      const discRes = discardSiteInterfaceDraft({
        actingUser: actor,
        rolePermissions: DEFAULT_ROLE_PERMISSIONS,
        state: initialSlice,
      });
      expect(discRes.ok).toBe(false);

      const restRes = restoreSiteInterfaceRevision({
        actingUser: actor,
        rolePermissions: DEFAULT_ROLE_PERMISSIONS,
        state: initialSlice,
        revisionId: 'missing-rev',
      });
      expect(restRes.ok).toBe(false);
    }
  });

  test('keeps published site unchanged while editing draft, then archives version on publish and supports rollback', () => {
    const baseState = {
      published: normalizeSiteContentConfig(DEFAULT_SITE_CONTENT),
      draft: null,
      history: [],
    };

    const customDraft: SiteContentConfig = {
      ...baseState.published,
      heroEyebrow: { ar: 'انطلاقة الموسم الصيفي', en: 'Summer Season Kickoff' },
      branding: {
        ...baseState.published.branding!,
        primaryColor: '#10b981',
        clubName: { ar: 'نادي إرث — صيف 2026', en: 'Erth Club Summer' },
      },
      sectionOrder: ['news', 'events', 'activities', 'membership'],
      visibleSections: {
        ...baseState.published.visibleSections,
        events: false,
      },
    };

    const draftResult = saveSiteInterfaceDraft({
      actingUser: adminUser,
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
      state: baseState,
      nextDraft: customDraft,
    });
    expect(draftResult.ok).toBe(true);
    expect(draftResult.nextState.draft?.heroEyebrow.ar).toBe('انطلاقة الموسم الصيفي');
    // Live published config MUST remain untouched until explicitly published
    expect(draftResult.nextState.published.heroEyebrow.ar).toBe(
      DEFAULT_SITE_CONTENT.heroEyebrow.ar
    );

    const publishResult = publishSiteInterfaceConfig({
      actingUser: adminUser,
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
      state: draftResult.nextState,
      note: 'نشر نسخة الموسم الصيفي',
    });
    expect(publishResult.ok).toBe(true);
    expect(publishResult.nextState.draft).toBeNull();
    expect(publishResult.nextState.published.heroEyebrow.ar).toBe('انطلاقة الموسم الصيفي');
    expect(publishResult.nextState.published.branding?.primaryColor).toBe('#10b981');
    expect(publishResult.nextState.history.length).toBe(1);
    expect(publishResult.nextState.history[0].config.heroEyebrow.ar).toBe(
      DEFAULT_SITE_CONTENT.heroEyebrow.ar
    );

    const revId = publishResult.nextState.history[0].id;
    const rollbackResult = restoreSiteInterfaceRevision({
      actingUser: adminUser,
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
      state: publishResult.nextState,
      revisionId: revId,
      publishImmediately: true,
    });
    expect(rollbackResult.ok).toBe(true);
    expect(rollbackResult.nextState.published.heroEyebrow.ar).toBe(
      DEFAULT_SITE_CONTENT.heroEyebrow.ar
    );
    expect(rollbackResult.nextState.history.length).toBe(2);
  });

  test('normalizes legacy SiteContentConfig objects cleanly without missing fields', () => {
    const legacy: SiteContentConfig = {
      heroEyebrow: { ar: 'قديم', en: 'Legacy' },
      heroSubtitle: { ar: 'وصف قديم', en: 'Legacy sub' },
      aboutVision: { ar: 'رؤية', en: 'Vision' },
      aboutMission: { ar: 'رسالة', en: 'Mission' },
      footerSlogan: { ar: 'شعار', en: 'Slogan' },
      contactLocation: { ar: 'مقر', en: 'HQ' },
      contactHours: { ar: 'ساعات', en: 'Hours' },
      contactPhone: '+213555000000',
      contactEmail: 'legacy@erth.test',
      visibleSections: {
        activities: true,
        events: true,
        news: false,
        membership: true,
      },
    };

    const normalized = normalizeSiteContentConfig(legacy);
    expect(normalized.branding?.primaryColor).toBe('#f97316');
    expect(normalized.sectionOrder).toEqual(['activities', 'events', 'news', 'membership']);
    expect(normalized.heroSlides?.length).toBeGreaterThan(0);
    expect(normalized.media?.aboutBannerImage).toBeTruthy();
    expect(normalized.visibleSections.news).toBe(false);
  });

  test('evaluates image resolution and file size warnings accurately', () => {
    expect(evaluateImageDimensions(1920, 1080, 450_000).quality).toBe('high');
    expect(evaluateImageDimensions(800, 500, 300_000).quality).toBe('acceptable');
    const lowRes = evaluateImageDimensions(150, 120, 10_000);
    expect(lowRes.quality).toBe('low');
    expect(lowRes.warningAr).toBeTruthy();

    const oversized = evaluateImageDimensions(1920, 1080, 2.5 * 1024 * 1024);
    expect(oversized.quality).toBe('low');
    expect(oversized.warningAr).toBeTruthy();
  });

  test('renders SiteInterfaceManagerPanel and dynamic HomePage SSR without crashing', () => {
    const published = normalizeSiteContentConfig(DEFAULT_SITE_CONTENT);
    const panelHtml = renderToStaticMarkup(
      React.createElement(
        SiteBrandingProvider,
        { branding: published.branding },
        React.createElement(SiteInterfaceManagerPanel, {
          language: 'ar',
          publishedContent: published,
          draftContent: null,
          revisionHistory: [],
          onSaveDraft: () => ({ ok: true }),
          onPublishDraft: () => ({ ok: true }),
          onDiscardDraft: () => ({ ok: true }),
          onRestoreRevision: () => ({ ok: true }),
          onResetDefaults: () => ({ ok: true }),
          showFeedback: () => {},
        })
      )
    );

    expect(panelHtml).toContain('إدارة واجهة الموقع');
    expect(panelHtml).toContain('معاينة قبل النشر');
    expect(panelHtml).toContain('حفظ كمسودة');
    expect(panelHtml).toContain('اعتماد ونشر للزوار');
    expect(panelHtml).toContain('localStorage');

    const customHomeConfig: SiteContentConfig = {
      ...published,
      sectionOrder: ['membership', 'news', 'events', 'activities'],
      sectionMeta: {
        ...published.sectionMeta!,
        membership: {
          title: { ar: 'انضم لنخبة إرث', en: 'Join Elite' },
          highlight: { ar: 'تميّز معنا', en: 'Shine With Us' },
          description: { ar: 'بوابة العضوية المحدثة', en: 'Updated Portal' },
          ctaLabel: { ar: 'سجل عضويتك', en: 'Sign Up' },
        },
      },
    };
    const homeHtml = renderToStaticMarkup(
      React.createElement(
        SiteBrandingProvider,
        { branding: customHomeConfig.branding },
        React.createElement(HomePage, {
          language: 'ar',
          news: [],
          events: [],
          siteContent: customHomeConfig,
          onNavigate: () => {},
          onSelectCategory: () => {},
          onOpenNewsArticle: () => {},
          onRegisterEvent: () => {},
        })
      )
    );
    expect(homeHtml).toContain('انضم لنخبة إرث');
    expect(homeHtml).toContain('سجل عضويتك');
  });
});
