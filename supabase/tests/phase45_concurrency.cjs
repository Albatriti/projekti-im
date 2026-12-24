// Run only against the disposable local PostgreSQL test database.
const { execFileSync, spawn } = require('node:child_process');
const assert = require('node:assert/strict');

const port = Number(process.argv[2]);
assert(Number.isInteger(port) && port >= 1024 && port <= 65535, 'Pass the disposable localhost port');
const args = ['-XqAt', '-h', '127.0.0.1', '-p', String(port), '-U', 'postgres', '-d', 'fixit_phase2_test',
  '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose'];
const owner = '00000000-0000-0000-0000-000000000001';
const customer = '00000000-0000-0000-0000-000000000002';
const asUser = (id) => "set role authenticated; set request.jwt.claim.sub = '" + id + "';";
const adminQuery = (sql) => execFileSync('psql', [...args, '-c', sql], { encoding: 'utf8' }).trim();
const day = "(date_trunc('week',now() at time zone 'Europe/Belgrade')::date+21)";
const booking = (d) => "insert into public.appointments(service_id,starts_at,ends_at)" +
  " select id,((" + d + ")+time '10:00') at time zone 'Europe/Belgrade'," +
  "(((" + d + ")+time '10:00') at time zone 'Europe/Belgrade')+make_interval(mins=>duration_min) from public.services order by id limit 1";
const block = (d) => "select public.ruaj_rregullin_e_orarit('block',null,null," + d + ",time '10:00',time '19:00')";

async function race(first, second, expected) {
  const winner = spawn('psql', args);
  let loser;
  try {
    await new Promise((resolve, reject) => {
      let output = '';
      let diagnostic = '';
      const timeout = setTimeout(() => reject(new Error('First transaction never acquired the lock: ' + diagnostic)), 5000);
      winner.stderr.on('data', (chunk) => { diagnostic += chunk; });
      winner.stdout.on('data', (chunk) => {
        output += chunk;
        if (output.includes('ready')) { clearTimeout(timeout); resolve(); }
      });
      winner.stdin.write("begin; " + first + "; select 'ready';\n");
    });
    loser = spawn('psql', [...args, '-c', "set lock_timeout='8s'; " + second], {
      env: { ...process.env, PGAPPNAME: 'phase45-schedule-race' },
    });
    let diagnostic = '';
    loser.stderr.on('data', (chunk) => { diagnostic += chunk; });
    const exited = new Promise((resolve) => loser.on('close', resolve));
    let blocked = false;
    for (let i = 0; i < 20; i++) {
      blocked = adminQuery("select exists(select from pg_stat_activity where application_name='phase45-schedule-race' and wait_event_type='Lock')") === 't';
      if (blocked) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert(blocked, 'Expected second transaction to wait on the schedule lock');
    winner.stdin.end('commit;\n');
    assert.notEqual(await exited, 0);
    assert(diagnostic.includes(expected), diagnostic);
    console.log('Concurrent loser waited, then received ' + expected);
  } finally {
    winner.kill();
    loser?.kill();
  }
}

async function main() {
  adminQuery("insert into salon_private.owners values ('" + owner + "') on conflict do nothing");
  await race(asUser(owner) + block(day), asUser(customer) + booking(day), 'PT422');
  await race(asUser(customer) + booking(day + '+1'), asUser(owner) + block(day + '+1'), 'PT409');
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
