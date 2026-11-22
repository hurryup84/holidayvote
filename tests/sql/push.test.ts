import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startServer, type Server } from './pgServer';

const A = '00000000-0000-7000-8000-00000000000a';
const B = '00000000-0000-7000-8000-00000000000b';
const C = '00000000-0000-7000-8000-00000000000c';
const VAC = '10000000-0000-7000-8000-00000000000a';
const HOUSE = '20000000-0000-7000-8000-00000000000a';
const APNS = 'a'.repeat(64);
const FCM = 'firebase-token:'.repeat(8);
interface Due {
  device_id: string; platform: string; token: string; environment: string | null;
  kind: string; local_date: string; title: string; body: string; route: string;
}
let server: Server;
const due = async (time = '2026-11-17T12:00:00Z') =>
  (await server.asAdmin<{ r: Due[] }>('select push_due_house($1) as r', [time]))[0].r;
const register = (user: string, platform: string, token: string, tz = 'UTC') =>
  server.as(user, `select register_push_device($1, $2, $3, 'en')`, [platform, token, tz]);

beforeAll(async () => {
  server = await startServer();
  await server.asAdmin('insert into auth.users (id) values ($1), ($2), ($3)', [A, B, C]);
  for (const [user, name] of [[A, 'Anna'], [B, 'Ben'], [C, 'Cleo']]) {
    await server.as(user, 'insert into profiles (id, display_name) values ($1, $2)', [user, name]);
    await server.as(user, `select accept_terms('2026-11')`);
  }
  await server.as(A, `insert into vacations (id, name, owner_id, created_by) values ($1, 'Summer', $2, $2)`, [VAC, A]);
  const [{ r }] = await server.as<{ r: { code: string } }>(A, 'select create_invite($1) as r', [VAC]);
  await server.as(B, 'select accept_invite($1)', [r.code]);
  await server.as(A, `insert into properties (id, vacation_id, url, title, created_by)
    values ($1, $2, 'https://example.com/house', 'Beach house', $3)`, [HOUSE, VAC, A]);
}, 30_000);
beforeEach(async () => {
  await server.asAdmin('delete from push_events');
  await server.asAdmin('truncate push_devices');
});
afterAll(async () => { await server?.db.close(); });

describe('Android and iOS push delivery', () => {
  it('upgrades a hash-only registration in place and keeps raw tokens private', async () => {
    const [legacy] = await server.asAdmin<{ id: string }>(`insert into push_devices (user_id, platform, secret_hash, tz)
      values ($1, 'android', encode(sha256(convert_to($2, 'UTF8')), 'hex'), 'UTC') returning id`, [B, FCM]);
    expect(await due()).toEqual([]);
    await register(B, 'android', FCM);
    await register(B, 'android', FCM);
    expect(await server.asAdmin('select id, fcm_token from push_devices')).toEqual([{ id: legacy.id, fcm_token: FCM }]);
    await expect(server.as(B, 'select fcm_token from push_devices')).rejects.toThrow(/permission denied|row-level security/);
    await expect(server.as(B, 'select push_due_house()')).rejects.toThrow(/permission denied/);
    await expect(register(B, 'android', '')).rejects.toThrow('bad_device');
  });

  it('returns platform-specific tokens and a complete delivery payload only for other members', async () => {
    await register(B, 'ios', APNS);
    await register(B, 'android', FCM);
    await register(A, 'android', 'self-'.repeat(12));
    await register(C, 'android', 'outsider-'.repeat(10));
    const rows = await due();
    expect(rows).toHaveLength(2);
    expect(rows.find((d) => d.platform === 'ios')).toMatchObject({ token: APNS, environment: null });
    expect(rows.find((d) => d.platform === 'android')).toMatchObject({
      token: FCM, environment: null, local_date: '2026-11-17', title: 'New holiday home',
      body: 'Anna added "Beach house" to "Summer".', route: `/vacations/${VAC}/houses/${HOUSE}`,
      kind: expect.stringMatching(/^house:/), device_id: expect.any(String),
    });
  });

  it('preserves daytime limits and sent receipts for both platforms', async () => {
    await register(B, 'ios', APNS);
    await register(B, 'android', FCM);
    expect(await due('2026-11-17T07:59:59Z')).toEqual([]);
    expect(await due('2026-11-17T08:00:00Z')).toHaveLength(2);
    expect(await due('2026-11-17T20:59:59Z')).toHaveLength(2);
    expect(await due('2026-11-17T21:00:00Z')).toEqual([]);
    for (const d of await due()) {
      await server.asAdmin('select push_mark_sent($1, $2, $3, $4)', [
        d.device_id, d.kind, d.local_date, d.platform === 'ios' ? 'sandbox' : null,
      ]);
    }
    expect(await due()).toEqual([]);
    expect((await server.asAdmin('select environment from push_devices where platform = $1', ['ios']))[0]).toEqual({ environment: 'sandbox' });
  });
});

describe('Per-vacation notification settings', () => {
  let bDevice: string;
  beforeEach(async () => {
    await register(B, 'ios', APNS);
    const [{ id }] = await server.asAdmin<{ id: string }>('select id from push_devices where user_id = $1', [B]);
    bDevice = id;
  });

  it('register_push_device returns the device id', async () => {
    const r = await server.as(B, "select register_push_device('ios', $1, 'UTC', 'en')", [APNS]);
    expect(r[0].register_push_device).toMatchObject({ ok: true, device_id: bDevice });
  });

  it('push_device_id returns this phone\'s device id', async () => {
    const [{ id }] = await server.as(B, 'select push_device_id() as id');
    expect(id).toBe(bDevice);
    const [{ id: aId }] = await server.as(A, 'select push_device_id() as id');
    expect(aId).toBeNull();
  });

  it('set/get push notification settings per vacation', async () => {
    await server.as(B, 'select set_push_notification_setting($1, $2, false)', [bDevice, VAC]);
    const [{ r }] = await server.as(B, 'select get_push_notification_settings($1) as r', [bDevice]);
    expect(r).toEqual([{ vacation_id: VAC, enabled: false }]);

    // Disabling the vacation removes it from due delivery.
    expect(await due()).toEqual([]);

    // Re-enable: delivery comes back.
    await server.as(B, 'select set_push_notification_setting($1, $2, true)', [bDevice, VAC]);
    const rows = await due();
    expect(rows).toHaveLength(1);
    expect(rows[0].device_id).toBe(bDevice);
  });

  it('settings are per device: disabling B\'s vacation on one device does not affect B\'s other device', async () => {
    await register(B, 'android', FCM);
    const iosRows = await server.asAdmin<{ id: string }>(
      'select id from push_devices where user_id = $1 and platform = $2 order by id', [B, 'ios']);
    const androidRows = await server.asAdmin<{ id: string }>(
      'select id from push_devices where user_id = $1 and platform = $2 order by id', [B, 'android']);
    const iosDevice = iosRows[0]?.id;
    const androidDevice = androidRows[0]?.id;

    // Disable the vacation on the iOS device only.
    await server.as(B, 'select set_push_notification_setting($1, $2, false)', [iosDevice, VAC]);

    const rows = await due();
    // Android device still gets it, iOS device does not.
    expect(rows.some((d) => d.device_id === androidDevice)).toBe(true);
    expect(rows.some((d) => d.device_id === iosDevice)).toBe(false);
  });

  it('unregister_push_device removes the device and its settings', async () => {
    await server.as(B, 'select set_push_notification_setting($1, $2, false)', [bDevice, VAC]);
    await server.as(B, 'select unregister_push_device($1)', [bDevice]);
    expect(await server.asAdmin('select count(*) from push_devices where id = $1', [bDevice]))
      .toEqual([{ count: 0 }]);
    expect(await server.asAdmin('select count(*) from push_notification_settings where device_id = $1', [bDevice]))
      .toEqual([{ count: 0 }]);
    await expect(server.as(B, 'select unregister_push_device($1)', [bDevice])).rejects.toThrow('no_device');
    await expect(server.as(A, 'select unregister_push_device($1)', [bDevice])).rejects.toThrow(/permission denied|no_device/);
  });
});

describe('Comment push notifications', () => {
  const COMMENT = '30000000-0000-7000-8000-00000000000a';
  beforeEach(async () => {
    await server.asAdmin('delete from push_notification_settings');
    await server.asAdmin('delete from push_events');
    await server.asAdmin('delete from push_sent');
    await server.asAdmin('delete from comments');
    await server.asAdmin('delete from push_devices');
    await server.as(B, `select register_push_device('ios', $1, 'UTC', 'en')`, ['a'.repeat(64)]);
    await server.as(A, `select register_push_device('android', $1, 'UTC', 'en')`, ['b'.repeat(64)]);
    await server.as(B, `insert into comments (id, vacation_id, property_id, text, created_by, updated_by, created_at, updated_at)
      values ($1, $2, $3, 'Lovely place!', $4, $4, '2026-11-17T10:00:00Z', '2026-11-17T10:00:00Z')`,
      [COMMENT, VAC, HOUSE, B]);
  });

  it('creates a comment push event for other vacation members', async () => {
    const rows = await due();
    const commentRow = rows.find((d) => d.kind.startsWith('comment:'));
    expect(commentRow).toBeDefined();
    expect(commentRow!.body).toBe('Ben commented on "Beach house": "Lovely place!".');
    expect(commentRow!.title).toBe('New comment');
    expect(commentRow!.route).toBe(`/vacations/${VAC}/houses/${HOUSE}`);
    // The person who added the comment (B) does not get notified; only A's android device does.
    const bDeviceIds = (await server.asAdmin<{ id: string }>('select id from push_devices where user_id = $1', [B])).map(d => d.id);
    expect(rows.some((d) => d.kind.startsWith('comment:') && bDeviceIds.includes(d.device_id))).toBe(false);
    const aDeviceIds = (await server.asAdmin<{ id: string }>('select id from push_devices where user_id = $1', [A])).map(d => d.id);
    expect(rows.some((d) => d.kind.startsWith('comment:') && aDeviceIds.includes(d.device_id))).toBe(true);
  });

  it('per-vacation setting disables comment notifications', async () => {
    const aDevice = (await server.asAdmin<{ id: string }>('select id from push_devices where user_id = $1 and platform = $2 order by id', [A, 'android']))[0].id;
    await server.as(A, 'select set_push_notification_setting($1, $2, false)', [aDevice, VAC]);
    const rows = await due();
    expect(rows.some((d) => d.kind.startsWith('comment:'))).toBe(false);
  });

  it('comment events are tracked separately in sent receipts', async () => {
    const rows = await due();
    const commentRow = rows.find((d) => d.kind.startsWith('comment:'));
    expect(commentRow).toBeDefined();
    // Mark this specific comment event as sent - it should not come again.
    await server.asAdmin('select push_mark_sent($1, $2, $3, $4)', [
      commentRow!.device_id, commentRow!.kind, '2026-11-17',
      commentRow!.platform === 'ios' ? 'sandbox' : null,
    ]);
    const rows2 = await due();
    expect(rows2.some((d) => d.kind.startsWith('comment:'))).toBe(false);
  });
});

describe('Member join push notifications', () => {
  const MEMBER = '40000000-0000-7000-8000-00000000000a';
  beforeEach(async () => {
    await server.asAdmin('delete from push_notification_settings');
    await server.asAdmin('delete from push_events');
    await server.asAdmin('delete from push_sent');
    await server.asAdmin('delete from push_devices');
    await server.asAdmin('delete from vacations where id = $1', [VAC]);
    await server.as(A, `insert into vacations (id, name, owner_id, created_by) values ($1, 'Summer', $2, $2)`, [VAC, A]);
    await server.as(B, `select register_push_device('ios', $1, 'UTC', 'en')`, ['a'.repeat(64)]);
    await server.as(A, `select register_push_device('android', $1, 'UTC', 'en')`, ['b'.repeat(64)]);
    await server.as(B, `insert into vacation_members (id, vacation_id, user_id, role, joined_at, created_at, updated_at)
      values ($1, $2, $3, 'member', '2026-11-17T10:00:00Z', '2026-11-17T10:00:00Z', '2026-11-17T10:00:00Z')`,
      [MEMBER, VAC, B]);
  });

  it('creates a member push event for other vacation members', async () => {
    const rows = await due();
    const memberRow = rows.find((d) => d.kind.startsWith('member:'));
    expect(memberRow).toBeDefined();
    expect(memberRow!.title).toBe('New member');
    expect(memberRow!.body).toBe('Ben joined "Summer".');
    expect(memberRow!.route).toBe(`/vacations/${VAC}`);
    // The person who joined (B) does not get notified; only A's android device does.
    const bDeviceIds = (await server.asAdmin<{ id: string }>('select id from push_devices where user_id = $1', [B])).map(d => d.id);
    expect(rows.some((d) => d.kind.startsWith('member:') && bDeviceIds.includes(d.device_id))).toBe(false);
    const aDeviceIds = (await server.asAdmin<{ id: string }>('select id from push_devices where user_id = $1', [A])).map(d => d.id);
    expect(rows.some((d) => d.kind.startsWith('member:') && aDeviceIds.includes(d.device_id))).toBe(true);
  });

  it('per-vacation setting disables member join notifications', async () => {
    const aDevice = (await server.asAdmin<{ id: string }>('select id from push_devices where user_id = $1 and platform = $2 order by id', [A, 'android']))[0].id;
    await server.as(A, 'select set_push_notification_setting($1, $2, false)', [aDevice, VAC]);
    const rows = await due();
    expect(rows.some((d) => d.kind.startsWith('member:'))).toBe(false);
  });

  it('member join events are tracked separately in sent receipts', async () => {
    const rows = await due();
    const memberRow = rows.find((d) => d.kind.startsWith('member:'));
    expect(memberRow).toBeDefined();
    // Mark this specific member event as sent - it should not come again.
    await server.asAdmin('select push_mark_sent($1, $2, $3, $4)', [
      memberRow!.device_id, memberRow!.kind, '2026-11-17',
      memberRow!.platform === 'ios' ? 'sandbox' : null,
    ]);
    const rows2 = await due();
    expect(rows2.some((d) => d.kind.startsWith('member:'))).toBe(false);
  });
});
