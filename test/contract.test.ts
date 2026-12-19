import { describe, expect, it } from 'vitest';
import {
  PRODUCT_KEYS,
  accessSchema,
  internalNoticeSeenPath,
  internalSessionSchema,
  internalUserPath,
  noticeSeenPath,
  toolMeSchema,
  userSummarySchema,
} from '../src/contract/index.js';

const session = {
  user: { id: '6f1c2c1e-8a8e-4a57-9a3e-2f0c9a0b7d11', displayName: 'Anna', avatarUrl: 'https://dispositio.app/api/avatar/x?v=1', locale: 'de' },
  csrfToken: 'a'.repeat(43),
  access: {
    novelist: { status: 'active', source: 'beta', endsAt: null },
    quest: { status: 'none' },
  },
  products: [
    { key: 'novelist', name: 'Dispositio Novelist', url: 'https://novelist.dispositio.app', status: 'live' },
    { key: 'quest', name: 'Dispositio Quest', url: null, status: 'soon' },
  ],
  sessionExpiresAt: '2026-11-18T10:00:00.000Z',
};

const notice = {
  id: '0b8f7a52-3f1e-4a8e-9a8d-6f2a1c9e0d41',
  title: 'Wartung am Sonntag',
  body: 'Kurz nicht erreichbar.\n\nEs geht nichts verloren.',
  link: { url: 'https://dispositio.app/hilfe', label: 'Mehr dazu' },
  kind: 'maintenance',
  startsAt: '2026-12-20T08:00:00.000Z',
};

describe('Vertrag: GET /internal/session', () => {
  it('nimmt die Antwort der Plattform an – ohne Mitteilungen (Plattform vor 1.5.0) mit leerer Liste', () => {
    expect(internalSessionSchema.parse(session)).toEqual({ ...session, notices: [] });
    const withNotices = { ...session, notices: [notice] };
    expect(internalSessionSchema.parse(withNotices)).toEqual(withNotices);
  });

  it('Mitteilungen: eine fehlerhafte fällt einzeln weg, ein Link ohne https auch, eine unbekannte Art gilt als info', () => {
    const parsed = internalSessionSchema.parse({
      ...session,
      notices: [
        notice,
        { ...notice, id: 'keine-uuid' },
        { ...notice, title: '' },
        'kaputt',
        { ...notice, id: '1b8f7a52-3f1e-4a8e-9a8d-6f2a1c9e0d41', link: { url: 'javascript:alert(1)', label: 'x' } },
        { ...notice, id: '2b8f7a52-3f1e-4a8e-9a8d-6f2a1c9e0d41', link: { url: 'http://dispositio.app', label: 'x' }, kind: 'neu' },
      ],
    });
    expect(parsed.notices.map((n) => [n.id.slice(0, 1), n.link, n.kind])).toEqual([
      ['0', notice.link, 'maintenance'],
      ['1', null, 'maintenance'],
      ['2', null, 'info'],
    ]);
    // keine Liste: leer statt Fehler
    expect(internalSessionSchema.parse({ ...session, notices: 'kaputt' }).notices).toEqual([]);
  });

  it('jedes Werkzeug muss im Zugang stehen', () => {
    expect(Object.keys(internalSessionSchema.shape.access.shape).sort()).toEqual([...PRODUCT_KEYS].sort());
    const { quest: _quest, ...onlyNovelist } = session.access;
    expect(internalSessionSchema.safeParse({ ...session, access: onlyNovelist }).success).toBe(false);
  });

  it('die E-Mail-Adresse gehört nicht zum Nutzer der Werkzeuge', () => {
    const parsed = internalSessionSchema.parse({ ...session, user: { ...session.user, email: 'anna@example.test' } });
    expect(parsed.user).not.toHaveProperty('email');
  });

  it('lehnt ungültige Werte ab', () => {
    expect(internalSessionSchema.safeParse({ ...session, user: { ...session.user, id: 'keine-uuid' } }).success).toBe(false);
    expect(internalSessionSchema.safeParse({ ...session, csrfToken: 'kurz' }).success).toBe(false);
    expect(internalSessionSchema.safeParse({ ...session, sessionExpiresAt: 'morgen' }).success).toBe(false);
  });
});

describe('Vertrag: Zugang', () => {
  it('drei Zustände mit ihren Angaben', () => {
    expect(accessSchema.parse({ status: 'active', source: 'manual', endsAt: '2026-12-01T00:00:00Z' })).toMatchObject({ status: 'active' });
    expect(accessSchema.parse({ status: 'expired', endedAt: '2026-10-01T00:00:00Z' })).toMatchObject({ status: 'expired' });
    expect(accessSchema.parse({ status: 'none' })).toEqual({ status: 'none' });
  });

  it('aktiver Zugang braucht eine bekannte Quelle, abgelaufener ein Datum', () => {
    expect(accessSchema.safeParse({ status: 'active', source: 'geschenkt', endsAt: null }).success).toBe(false);
    expect(accessSchema.safeParse({ status: 'expired' }).success).toBe(false);
  });
});

describe('Vertrag: /api/me und Mitteilungen', () => {
  const me = { user: session.user, csrfToken: session.csrfToken, product: 'novelist', access: session.access.novelist, products: session.products, platformUrl: 'https://dispositio.app', dev: false };

  it('Mitteilungen in /api/me; ein Werkzeug-Server vor 1.5.0 liefert keine – leere Liste', () => {
    expect(toolMeSchema.parse(me).notices).toEqual([]);
    expect(toolMeSchema.parse({ ...me, notices: [notice] }).notices).toEqual([notice]);
  });

  it('Pfade zum Melden „gesehen“: intern bei der Plattform, in der API des Werkzeugs', () => {
    expect(internalNoticeSeenPath(notice.id)).toBe(`/internal/notices/${notice.id}/seen`);
    expect(internalNoticeSeenPath('a/b')).toBe('/internal/notices/a%2Fb/seen');
    expect(noticeSeenPath(notice.id)).toBe(`/api/notices/${notice.id}/seen`);
  });
});

describe('Vertrag: Endpunkte der Werkzeuge', () => {
  it('Pfad zum Löschen eines Nutzers', () => {
    expect(internalUserPath('6f1c2c1e-8a8e-4a57-9a3e-2f0c9a0b7d11')).toBe('/internal/users/6f1c2c1e-8a8e-4a57-9a3e-2f0c9a0b7d11');
    expect(internalUserPath('a/b')).toBe('/internal/users/a%2Fb');
  });

  it('Zusammenfassung eines Nutzers', () => {
    expect(userSummarySchema.parse({ projects: 2, words: 81234, lastActivityAt: null })).toEqual({ projects: 2, words: 81234, lastActivityAt: null });
    expect(userSummarySchema.safeParse({ projects: -1, words: 0, lastActivityAt: null }).success).toBe(false);
  });
});
