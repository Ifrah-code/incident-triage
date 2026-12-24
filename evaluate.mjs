const API = 'http://localhost:8080/api/incidents'

// Solved past incidents: [key, title, description, fix]
const past = [
  ['deploy', 'Checkout API timeouts', 'Requests timing out after a new release.', 'Rolled back the release'],
  ['db', 'Database connection errors', 'Connection pool exhausted and queries failing.', 'Increased pool size and fixed a connection leak'],
  ['disk', 'Reporting server disk full', 'Log files filled the disk and jobs stopped.', 'Cleared old logs and added log rotation'],
  ['cert', 'Login page certificate error', 'Browsers show an expired SSL certificate.', 'Renewed the certificate'],
  ['memory', 'Search service keeps restarting', 'Out of memory errors and containers crashing.', 'Raised the memory limit and fixed a memory leak'],
  ['queue', 'Email notifications delayed', 'Message queue backlog growing and consumers slow.', 'Added more queue consumers']
]

// New incidents: [title, description, matching past key, expected priority]
const tests = [
  ['Payment requests failing', 'All customers get timeouts since the release.', 'deploy', 'P1'],
  ['Order API slow', 'Some requests are timing out after deployment.', 'deploy', 'P2'],
  ['Profile page broken after update', 'A few users see errors since the new version.', 'deploy', 'P3'],
  ['Cart service errors', 'Nobody can check out; failures began right after release.', 'deploy', 'P1'],
  ['Orders not saving', 'All orders fail with database connection errors.', 'db', 'P1'],
  ['Slow account lookups', 'Queries intermittently fail, connection pool looks exhausted.', 'db', 'P2'],
  ['Admin report query error', 'One internal report cannot connect to the database.', 'db', 'P3'],
  ['Nightly job stopped', 'Internal batch job failed because the disk is full.', 'disk', 'P3'],
  ['Uploads failing', 'All customer uploads fail; server has no free disk space.', 'disk', 'P1'],
  ['Disk usage warning', 'Test server disk is 85 percent full of logs.', 'disk', 'P4'],
  ['Website shows security warning', 'All visitors see an expired certificate.', 'cert', 'P1'],
  ['Partner integration rejected', 'One partner reports SSL handshake failures.', 'cert', 'P2'],
  ['Staging certificate expiring', 'Certificate on the test site expires next week.', 'cert', 'P4'],
  ['Recommendation pods crashing', 'Containers restart repeatedly with out of memory errors; customers see blank suggestions.', 'memory', 'P2'],
  ['Search unavailable', 'No customer can search; the service keeps restarting.', 'memory', 'P1'],
  ['Test environment restarting', 'A test container crashes once a day with memory errors.', 'memory', 'P4'],
  ['Password reset emails late', 'Users wait an hour; the queue has a large backlog.', 'queue', 'P2'],
  ['SMS alerts delayed', 'Messages are piling up and consumers are slow.', 'queue', 'P2'],
  ['Weekly newsletter slow', 'Marketing emails are delayed by a few hours.', 'queue', 'P4'],
  ['Invoices not arriving', 'Invoice emails for some customers are stuck waiting.', 'queue', 'P3']
]

const json = { 'Content-Type': 'application/json' }
const send = async (url, method = 'GET', body) => {
  const res = await fetch(url, { method, headers: json, body: body && JSON.stringify(body) })
  if (!res.ok) throw new Error(`${method} ${url} failed: ${res.status}`)
  return res
}
const create = async (title, description) =>
  (await send(API, 'POST', { title, description, service: 'test' })).json()

const ids = {}
for (const [key, title, description, resolution] of past) {
  const saved = await create(title, description)
  await send(`${API}/${saved.id}`, 'PATCH', { resolution })
  ids[key] = saved.id
}

let matched = 0, agreed = 0, answered = 0
for (const [title, description, key, expected] of tests) {
  const { id } = await create(title, description)
  const similar = await (await send(`${API}/${id}/similar`)).json()
  const hit = similar.some(i => i.id === ids[key])
  if (hit) matched++

  const text = await (await send(`${API}/${id}/suggest`)).text()
  const actual = text.match(/Priority\W*(P[1-4])/i)?.[1].toUpperCase()
  if (actual) answered++
  if (actual === expected) agreed++

  console.log(`${title}: match=${hit ? 'yes' : 'no'} expected=${expected} AI=${actual ?? 'no answer'}`)
  await new Promise(r => setTimeout(r, 7000)) // stay within free limits
}

console.log(`\nMatch in top three: ${matched}/${tests.length}`)
console.log(`Priority agreement: ${agreed}/${answered} answered (${tests.length - answered} unanswered)`)