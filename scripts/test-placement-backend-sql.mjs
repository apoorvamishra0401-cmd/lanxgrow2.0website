import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
const { PGlite } = process.env.PLACEMENT_PGLITE_MODULE
  ? await import(process.env.PLACEMENT_PGLITE_MODULE)
  : await import('@electric-sql/pglite');

test('placement migrations isolate accounts and gate paid days and audit bookings', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'lanx-placement-qa-'));
  let db = new PGlite(dataDir);
  const a = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const b = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const slot = '11111111-1111-1111-1111-111111111111';
  const key = '22222222-2222-2222-2222-222222222222';
  const query = async (sql, values) => (await db.query(sql, values)).rows[0]?.result;
  const account = async id => {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
    await db.exec('set role authenticated');
  };
  const access = () => query('select public.placement_access_v1() as result');
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth; create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated;`);
    await db.exec(await readFile(new URL('../supabase/migrations/20261202235000_placement_backend.sql', import.meta.url),'utf8'));
    await db.query('insert into auth.users(id) values ($1), ($2)', [a,b]);
    await db.query("insert into placement_private.audit_slots values ($1, now()+interval '2 days', true)", [slot]);
    await db.exec('set role anon');
    await assert.rejects(access(), /permission denied/);
    await db.exec('reset role');
    await db.query("update auth.users set raw_user_meta_data = $2 where id = $1", [a, {placement_preferences:{target:'General Campus Drive',examWindow:'In 7 days'}}]);
    await account(a);
    assert.equal((await query('select public.placement_preferences_v1() as result')).recommended_simulator, 'TCS / Infosys HR Rapid-Fire');
    await assert.rejects(db.query('select * from placement_private.pass'), /permission denied/);
    assert.equal((await access()).day1Open, true);
    await db.query('select public.placement_require_day_v1(1)');
    await assert.rejects(db.query('select public.placement_require_day_v1(2)'), /locked/);
    await assert.rejects(db.query('select public.placement_require_day_v1(8)'), /Invalid Sprint day/);
    assert.equal((await query('select public.placement_save_preferences_v1($1,$2) as result',['Capgemini','In <3 days'])).recommended_simulator, 'Versant / Mettl English Screen');
    await assert.rejects(db.query("select public.placement_save_preferences_v1('Other','This Month')"), /valid target/);
    assert.equal((await query('select public.placement_preferences_v1() as result')).exam_window,'In <3 days');
    await account(b);
    assert.equal((await query('select public.placement_preferences_v1() as result')).target_company_or_test,null);

    await query('select public.placement_save_preferences_v1($1,$2) as result',['Accenture','This Month']);

    // Reopen the same isolated database and simulate fresh verified identity claims.
    await db.close();
    db = new PGlite(dataDir);
    await db.exec('set role authenticated');
    await assert.rejects(query('select public.placement_preferences_v1() as result'), /Authentication required/);
    await account(a);
    const preferences = () => query('select public.placement_preferences_v1() as result');
    assert.deepEqual(await preferences(), {
      target_company_or_test:'Capgemini', exam_window:'In <3 days',
      recommended_simulator:'Versant / Mettl English Screen',
    });
    await assert.rejects(db.query("select public.placement_save_preferences_v1('TCS','Tomorrow')"), /valid target and exam window/);
    await assert.rejects(db.query("select public.placement_save_preferences_v1(null,'In 7 days')"), /valid target and exam window/);
    assert.equal((await preferences()).target_company_or_test,'Capgemini');
    await account(b);
    assert.deepEqual(await preferences(), {
      target_company_or_test:'Accenture', exam_window:'This Month',
      recommended_simulator:'Accenture Communication Simulator',
    });

    await assert.rejects(db.query("update placement_private.pass set payment_status='settled'"), /permission denied/);
    await assert.rejects(db.query("insert into placement_private.day_one values ($1,'forged-b',now())",[b]), /permission denied/);
    const asService = () => db.exec('reset role; set role service_role');
    await asService();
    await db.query(`insert into placement_private.pass values
      ($1,'payment-a','placement-7-day-crash-pass','INR',41100,'pending',now()-interval '1 day',now()+interval '6 days',null)`,[a]);
    await account(a);
    assert.deepEqual((await access()).unlockedPaidDays,[]);
    const book = () => query('select public.placement_book_audit_v1($1,$2) as result',[slot,key]);
    await assert.rejects(book(), /settled INR 411/);
    await assert.rejects(db.query('select public.placement_require_day_v1(2)'), /locked/);
    await asService();
    await db.query("update placement_private.pass set payment_status='settled' where account_id=$1",[a]);
    await account(a);
    assert.deepEqual((await access()).unlockedPaidDays,[2,3,4,5,6,7]);
    for (const day of [2,3,4,5,6,7]) await db.query('select public.placement_require_day_v1($1)',[day]);
    await assert.rejects(book(), /verified Day 1/);
    await asService();
    await db.query("insert into placement_private.day_one values ($1,'verified-a',now())",[a]);
    await account(a);
    assert.equal((await access()).canBookRejectionAudit,true);
    const booking = await book();
    assert.equal(booking.status,'booked');
    assert.deepEqual(await book(),booking);
    await account(b);
    assert.deepEqual((await access()).unlockedPaidDays,[]);
    await assert.rejects(book(), /settled INR 411/);
    for (const update of [
      "payment_status='failed'", "payment_status='refunded'", "amount_minor=41099",
      "revoked_at=now()", "expires_at=now()-interval '1 hour'",
    ]) {
      await asService();
      await db.exec(`update placement_private.pass set payment_status='settled', amount_minor=41100, revoked_at=null, expires_at=now()+interval '6 days'; update placement_private.pass set ${update}`);
      await account(a);
      assert.deepEqual((await access()).unlockedPaidDays,[]);
      await assert.rejects(db.query('select public.placement_require_day_v1(7)'), /locked/);
      await assert.rejects(book(), /settled INR 411/);
    }
    await asService();
    await db.query(`insert into placement_private.pass values
      ($1,'payment-b','placement-7-day-crash-pass','INR',41100,'settled',now()-interval '1 day',now()+interval '6 days',null)`,[b]);
    await db.query("insert into placement_private.day_one values ($1,'verified-b',now())",[b]);
    await account(b);
    assert.equal((await access()).canBookRejectionAudit,true);
    await assert.rejects(book(), /slot is unavailable/);
  } finally {
    await db.close();
    await rm(dataDir, {recursive:true, force:true});
  }
});
