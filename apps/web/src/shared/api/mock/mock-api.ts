// Demo data that runs in the browser instead of a backend.
// No real authentication, market data or investment calculation happens here.
// State lives in localStorage so it survives reloads; resetMockData() clears it.
import { buildTestPdf, type PdfSection } from './mock-pdf'

// Request bodies come from the app as untyped JSON, like a real server would see them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Body = Record<string, any>

export interface MockRequest { method: string; path: string; query: URLSearchParams; body: Body; headers: Record<string, string> }
export interface MockResponse { status: number; body: unknown }

const DB_KEY = 'investment-dss.mock-db.v1'
const SESSION_KEY = 'investment-dss.mock-session.v1'
const ANALYSIS_DELAY_MS = 2800
const REPORT_DELAY_MS = 1000
const DEMO_EMAIL = 'demo@example.com'
const DEMO_PASSWORD = 'demo-password'
export const demoCredentials = { email: DEMO_EMAIL, password: DEMO_PASSWORD }

const date = '2026-12-01'
const fixtureSource = 'Тестовый источник'
const logo = (name: string) => `/mock/logos/${name}.png`

interface Instrument {
  ticker: string; name: string; kind: string; price: number; currency: string; asOf: string
  changePercent: number; changePeriod: string; source: string; sector: string; exchange: string
  logoUrl: string | null; dataStatus?: 'CURRENT' | 'STALE' | 'UNAVAILABLE'
}
const quote: Instrument = { ticker: 'VOO', name: 'Пример ETF', kind: 'ETF', price: 100, currency: 'USD', asOf: date, changePercent: 1.2, changePeriod: '1 день', source: fixtureSource, sector: 'Индексы', exchange: 'TEST', logoUrl: logo('index-sample') }
const instruments: Instrument[] = [
  quote,
  { ...quote, ticker: 'BND', name: 'Пример облигационного ETF', price: 72.4, changePercent: -0.3, logoUrl: null },
  { ...quote, ticker: 'TESTE', kind: 'Акция', name: 'Тестовая акция', price: 184.1, changePercent: 2.7, sector: 'Пример сектора', logoUrl: logo('equity-sample') },
  { ...quote, ticker: 'TESTB', kind: 'Облигация', name: 'Тестовая облигация', price: 98.6, changePercent: 0.1, sector: 'Долговые инструменты', logoUrl: logo('bond-sample') },
  { ...quote, ticker: 'TESTD', kind: 'Акция', name: 'Тестовая акция с падением', price: 41.9, changePercent: -3.4, sector: 'Пример сектора', logoUrl: null },
  { ...quote, ticker: 'TESTS', kind: 'ETF', name: 'Тестовый ETF с устаревшими данными', price: 55, changePercent: 0.4, asOf: '2026-11-20', dataStatus: 'STALE', logoUrl: null },
]
const instrumentByTicker = new Map(instruments.map(item => [item.ticker, item]))

const initialNotificationSettings = { notice: 'Демо-режим сохраняет выбор только в этом браузере и не отправляет уведомления.', categories: [{ id: 'risk', title: 'Изменение оценочного риска', description: 'События об изменениях риска виртуального портфеля.', enabled: true, available: true }, { id: 'data', title: 'Статус данных', description: 'Сообщения об актуальности рыночных данных.', enabled: true, available: true }, { id: 'email', title: 'Уведомления по email', description: 'Доставка на электронную почту.', enabled: false, available: false }] }

interface Allocation { asset: string; weightPercent: number; name?: string; kind?: string; currency?: string; logoUrl?: string | null; rationale: string }
interface Job { id: string; startedAt: number; input: { amountKzt: number; horizonMonths: number; maxLossPercent: number }; outcome: string; allocation: Allocation[]; cancelled: boolean }
interface Holding { ticker: string; name?: string; logoUrl?: string | null; weightPercent: number | null; valueKzt: number | null; quantity?: number }
interface PortfolioEvent { id: string; date: string; title: string; description: string; versionId?: string; analysisId?: string }
interface Observation { status: string; asOf: string; startKzt: number | null; currentKzt: number | null; horizonMonths: number | null; startedAt: string | null; analysisId?: string; canStart: boolean; canComplete?: boolean; note?: string }
interface Portfolio {
  id: string; name: string; valuationKzt: number | null; asOf: string; changePercent: number | null; period: string | null
  versionId: string; analysisId?: string; horizonMonths?: number; initialKzt?: number; archived?: boolean
  holdings: Holding[]; risk: unknown[]; diversification: unknown[]; attribution: unknown[]; events: PortfolioEvent[]
  versions: { id: string; createdAt: string; name: string; holdings: Holding[]; asOf: string }[]; observation?: Observation
}
interface Optimization { portfolioId: string; baseVersionId: string; response: Body }
interface Preview { id: string; runId: string; asOf: string; warning: string; sections: PdfSection[] }
interface Report { id: string; status: string; fileName: string; generatedAt: string; asOf: string; previewId: string; readyAt: number }
interface ImportDraft { id: string; asOf: string; warning: string; portfolioId?: string; rows: { id: string; ticker: string; logoUrl?: string | null; quantity: number; status: string; message?: string }[] }
interface Account {
  email: string; password: string; profile: Body | null; notificationSettings: typeof initialNotificationSettings
  watch: string[]; portfolios: Portfolio[]; runs: string[]; jobs: Record<string, Job>
  reports: Report[]; previews: Preview[]; optimizations: Optimization[]; imports: ImportDraft[]
  idempotency: Record<string, unknown>; acknowledgedAlerts: string[]
}
interface Db { accounts: Record<string, Account> }

const uuid = () => crypto.randomUUID()

function createAccount(db: Db, email: string, password: string): Account {
  const account: Account = {
    email, password, profile: null, notificationSettings: structuredClone(initialNotificationSettings),
    watch: [], portfolios: [], runs: [], jobs: {}, reports: [], previews: [], optimizations: [], imports: [],
    idempotency: {}, acknowledgedAlerts: [],
  }
  db.accounts[email] = account
  return account
}

function seedDemo(db: Db) {
  const account = createAccount(db, DEMO_EMAIL, DEMO_PASSWORD)
  account.profile = { amountKzt: 1_000_000, includesReserve: true, reserveKzt: 200_000, horizonMonths: 24, maxLossPercent: 15, affectsExpenses: 'no', followHorizon: 'yes', goal: 'Рост капитала' }
  account.watch = ['VOO', 'TESTE']
  const job = startJob(account, { source: 'new' }, Date.now() - 24 * 60 * 60 * 1000)
  if (job) savePortfolio(account, analysisResult(job))
}

function freshDb(): Db {
  const db: Db = { accounts: {} }
  seedDemo(db)
  return db
}

function loadDb(): Db {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const stored = JSON.parse(raw) as Db
      if (!stored.accounts[DEMO_EMAIL]) seedDemo(stored)
      stored.accounts[DEMO_EMAIL].password = DEMO_PASSWORD
      return stored
    }
  } catch { /* Corrupt or unavailable storage falls back to fresh demo data. */ }
  return freshDb()
}

let db = loadDb()
const save = () => { try { localStorage.setItem(DB_KEY, JSON.stringify(db)) } catch { /* Storage may be full or disabled. */ } }
const currentEmail = () => { try { return localStorage.getItem(SESSION_KEY) } catch { return null } }
const setSession = (email: string | null) => { try { if (email) localStorage.setItem(SESSION_KEY, email); else localStorage.removeItem(SESSION_KEY) } catch { /* ignore */ } }

export function resetMockData() {
  db = freshDb()
  setSession(null)
  save()
}

// Blob URLs for generated PDFs live only in this page; they are rebuilt on demand.
const fileUrls = new Map<string, string>()
function fileUrl(key: string, build: () => Blob) {
  let url = fileUrls.get(key)
  if (!url) { url = URL.createObjectURL(build()); fileUrls.set(key, url) }
  return url
}

function snapshot(job: Job, status: string): Body {
  const { id, input, allocation } = job
  return {
    id, status, ...input, asOf: date, source: fixtureSource,
    ...(status === 'READY' ? { allocation, rationale: 'Тестовый состав для проверки интерфейса.', forecast: { lowerPercent: -5, upperPercent: 8, period: `${input.horizonMonths} мес.` }, riskPercent: -9.4, riskPeriod: '1 год', riskMethod: 'Тестовая оценка CVaR' } : {}),
    ...(status === 'INFEASIBLE' ? { reason: 'Тестовый отказ при заданных ограничениях.' } : {}),
    ...(status === 'INSUFFICIENT_DATA' ? { reason: 'Тестовый инструмент без достаточной истории.', sampleSize: 12, missingMetrics: ['CVaR'] } : {}),
    ...(status === 'STALE_DATA' ? { reason: 'Тестовые котировки требуют обновления.' } : {}),
    ...(status === 'MODEL_UNAVAILABLE' ? { reason: 'Тестовая модель недоступна.' } : {}),
    ...(status === 'FAILED' ? { reason: 'Тестовый сбой расчёта.' } : {}),
    ...(status === 'CANCELLED' ? { reason: 'Тестовый расчёт отменён.' } : {}),
  }
}

function analysisResult(job: Job, account?: Account): Body {
  const elapsed = Date.now() - job.startedAt
  const status = job.cancelled ? 'CANCELLED' : elapsed >= ANALYSIS_DELAY_MS ? job.outcome : elapsed < ANALYSIS_DELAY_MS / 5 ? 'QUEUED' : 'RUNNING'
  const result = snapshot(job, status)
  const saved = account?.portfolios.find(item => item.analysisId === job.id)
  if (saved) result.portfolioId = saved.id
  if (status === 'QUEUED') result.stage = 'В очереди на расчёт'
  if (status === 'RUNNING') result.stage = elapsed < ANALYSIS_DELAY_MS * 0.6 ? 'Проверяем тестовые котировки и исходные данные' : 'Готовим тестовый сценарий и объяснение'
  return result
}

function startJob(account: Account, input: Body, startedAt = Date.now()): Job | null {
  const profile = account.profile ?? {}
  const selectedPortfolio = input.source === 'current' ? account.portfolios.find(item => item.id === input.portfolioId) : undefined
  const amountKzt: number = input.amountKzt ?? (profile.amountKzt - (profile.includesReserve ? profile.reserveKzt : 0))
  const horizonMonths: number = input.horizonMonths ?? profile.horizonMonths
  const maxLossPercent: number = input.maxLossPercent ?? profile.maxLossPercent
  const tickers: unknown = input.source === 'selected' ? input.tickers : selectedPortfolio?.holdings.map(item => item.ticker) ?? ['VOO', 'BND']
  if (!Array.isArray(tickers) || !tickers.length || tickers.some(ticker => typeof ticker !== 'string' || !ticker.trim())) return null
  const list = tickers as string[]
  const supported = list.every(ticker => instrumentByTicker.has(ticker))
  const outcome = !supported ? 'INSUFFICIENT_DATA' : maxLossPercent === 0 ? 'INFEASIBLE' : 'READY'
  const unique = [...new Set(list)]
  const allocation = unique.map((asset, index) => {
    const instrument = instrumentByTicker.get(asset)
    const weightPercent = unique.length === 2 ? (index === 0 ? 60 : 40) : Math.round(10000 / unique.length) / 100
    return { asset, weightPercent, name: instrument?.name, kind: instrument?.kind, currency: instrument?.currency, logoUrl: instrument?.logoUrl, rationale: 'Тестовое объяснение' }
  })
  const job: Job = { id: uuid(), startedAt, input: { amountKzt, horizonMonths, maxLossPercent }, outcome, allocation, cancelled: false }
  account.jobs[job.id] = job
  account.runs.unshift(job.id)
  return job
}

function savePortfolio(account: Account, result: Body): Portfolio {
  const valuationKzt = Math.round(result.amountKzt * 1.01)
  const item: Portfolio = {
    id: uuid(), name: 'Тестовый портфель', valuationKzt, asOf: '2026-12-02',
    changePercent: 1, period: '1 день', versionId: uuid(), analysisId: result.id,
    horizonMonths: result.horizonMonths, initialKzt: result.amountKzt,
    holdings: (result.allocation as Allocation[]).map(position => ({ ticker: position.asset, name: position.name, logoUrl: position.logoUrl, weightPercent: position.weightPercent, valueKzt: valuationKzt * position.weightPercent / 100 })),
    risk: [], diversification: [], attribution: [], events: [], versions: [],
  }
  item.versions.push({ id: item.versionId, createdAt: date, name: item.name, holdings: structuredClone(item.holdings), asOf: date })
  item.events.push({ id: uuid(), date, title: 'Тестовое создание портфеля', description: 'Исходная виртуальная версия.', versionId: item.versionId, analysisId: result.id })
  account.portfolios.unshift(item)
  return item
}

const periodPoints: Record<string, number> = { '1w': 6, '1m': 22, '3m': 64, '6m': 126, '1y': 250, '3y': 156, '5y': 260, max: 260 }

// Deterministic pseudo-random walk so charts look alive but stay stable between reloads.
function series(seedText: string, count: number, end: number, volatility: number) {
  let seed = [...seedText].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7)
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32 - 0.5 }
  const values = [end]
  for (let index = 1; index < count; index++) values.unshift(values[0] * (1 - random() * volatility))
  const last = new Date(`${date}T00:00:00Z`)
  return values.map((value, index) => {
    const day = new Date(last)
    day.setUTCDate(last.getUTCDate() - (count - 1 - index))
    return { date: day.toISOString().slice(0, 10), value: Math.round(value * 100) / 100 }
  })
}

const serviceInfo = () => ({ title: 'Тестовые сведения', asOf: date, source: fixtureSource, sections: [{ title: 'Информация', text: 'Содержимое для проверки интерфейса.' }] })
const ok = (body: unknown = null, status = 200): MockResponse => ({ status, body })
const fail = (status: number): MockResponse => ({ status, body: {} })

export function handleMockRequest(req: MockRequest): MockResponse {
  const response = route(req)
  save()
  return response
}

function route({ method, path, query, body, headers }: MockRequest): MockResponse {
  const decode = decodeURIComponent
  const key = headers['idempotency-key']
  let m: RegExpMatchArray | null
  const email = currentEmail()
  const account = email ? db.accounts[email] : undefined
  const sessionData = (user: Account) => ({ user: { email: user.email }, hasProfile: Boolean(user.profile) })

  if (path === '/session') return account ? ok(sessionData(account)) : fail(401)
  if (method === 'POST' && (path === '/auth/login' || path === '/auth/register')) {
    const loginEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    // Demo only: trim so a password copied with stray spaces still works.
    const password = typeof body.password === 'string' ? body.password.trim() : body.password
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail) || typeof password !== 'string' || password.length < 8) return fail(422)
    let user = db.accounts[loginEmail]
    if (path === '/auth/register') {
      if (user) return fail(409)
      user = createAccount(db, loginEmail, password)
    } else if (user?.password !== password) return fail(401)
    setSession(loginEmail)
    return ok(sessionData(user))
  }
  if (path === '/auth/password-reset') return ok()
  if (path === '/auth/logout') { setSession(null); return ok() }
  if (path === '/service/terms' || path === '/service/privacy') return ok(serviceInfo())
  if (!account) return fail(401)

  const { portfolios, jobs, runs, idempotency } = account
  const portfolio = (id: string) => portfolios.find(item => item.id === id)
  const job = (id: string) => jobs[id] as Job | undefined
  const remembered = (cacheKey: string | undefined | false) => (cacheKey && cacheKey in idempotency ? idempotency[cacheKey] : undefined)
  const remember = (cacheKey: string | undefined | false, value: unknown) => { if (cacheKey) idempotency[cacheKey] = value; return ok(value) }

  if (path === '/account/export') return ok({ downloadUrl: '' })
  if (path === '/account' && method === 'DELETE') return ok({ status: 'PENDING' })
  if (path === '/profiles/current') return account.profile ? ok({ id: 'profile1', input: account.profile }) : fail(404)
  if (path === '/profiles' && method === 'POST') {
    const cached = remembered(key && `profile:${key}`)
    if (cached) return ok(cached)
    account.profile = body
    return remember(key && `profile:${key}`, { id: 'profile1' })
  }
  if (path === '/home') {
    const primary = portfolios.find(item => !item.archived)
    const latestJob = runs.length ? job(runs[0]) : undefined
    const latest = latestJob ? analysisResult(latestJob, account) : null
    return ok({
      portfolio: primary ? { ...primary, valueKzt: primary.valuationKzt } : null,
      decision: latest ? { runId: latest.id, status: latest.status, summary: latest.rationale ?? latest.stage ?? latest.reason, asOf: latest.asOf } : null,
      risk: primary ? 'Тестовая оценка: возможная просадка за год — до 9,4% при выбранном горизонте.' : null,
    })
  }
  if (path === '/daily-brief') {
    const comparable = portfolios.find(item => !item.archived && item.changePercent != null && item.period)
    return ok({ eligible: Boolean(comparable), asOf: comparable?.asOf ?? null, period: comparable?.period ?? null, cards: comparable ? [{ id: 'brief1', title: 'Тестовое изменение стоимости', value: `${comparable.changePercent}%`, text: 'Пример виртуального изменения.', actionPath: `/portfolios/${comparable.id}`, actionLabel: 'Открыть портфель' }, { id: 'brief2', title: 'Статус данных', text: 'Один тестовый инструмент показывает устаревшие котировки.', actionPath: '/market', actionLabel: 'Открыть рынок' }] : [] })
  }
  if (path === '/instruments') {
    const search = (query.get('q') ?? '').toLowerCase()
    return ok(instruments.filter(item => `${item.ticker} ${item.name}`.toLowerCase().includes(search)))
  }
  if (path === '/watchlist') return ok(account.watch)
  if ((m = path.match(/^\/watchlist\/([^/]+)$/))) {
    const ticker = decode(m[1])
    account.watch = method === 'PUT' ? [...new Set([...account.watch, ticker])] : account.watch.filter(item => item !== ticker)
    return ok()
  }
  if ((m = path.match(/^\/instruments\/([^/]+)(?:\/(history|risk|model|fundamentals))?$/))) {
    const item = instrumentByTicker.get(decode(m[1]))
    if (!item) return fail(404)
    if (!m[2]) return ok(item)
    if (m[2] === 'history') {
      const count = periodPoints[query.get('period') ?? ''] ?? 64
      return ok({ points: series(item.ticker, count, item.price, 0.03).map(point => ({ date: point.date, price: point.value })), currency: item.currency, source: fixtureSource, asOf: item.asOf, adjustment: query.get('adjustment') === 'raw' ? 'raw' : 'adjusted', availableAdjustments: ['adjusted', 'raw'] })
    }
    const details: Record<string, { title: string; value: string; context?: string }[]> = {
      risk: [{ title: 'Волатильность', value: '14,2%', context: 'Тестовое значение за год' }, { title: 'Максимальная просадка', value: '−18,5%', context: 'Тестовое значение' }],
      model: [{ title: 'Оценка модели', value: 'Нейтрально', context: 'Демонстрационный вывод' }],
      fundamentals: [{ title: 'Расходы фонда', value: '0,03%' }, { title: 'Дивидендная доходность', value: '1,4%' }],
    }
    return ok({ items: details[m[2]], asOf: date, source: fixtureSource, warning: 'Показатели тестовые и не отражают реальный рынок.' })
  }
  if (path === '/analysis-runs' && method === 'POST') {
    const existing = remembered(key && `run:${key}`)
    if (typeof existing === 'string' && job(existing)) return ok(analysisResult(job(existing)!, account))
    if (!account.profile || body.profileId !== 'profile1' || (body.source === 'current' && !portfolios.some(item => item.id === body.portfolioId && !item.archived))) return fail(400)
    const started = startJob(account, body)
    if (!started) return fail(400)
    if (key) idempotency[`run:${key}`] = started.id
    return ok(analysisResult(started, account))
  }
  if (path === '/analysis-runs') return ok(runs.map(id => {
    const result = analysisResult(jobs[id], account)
    return { id, status: result.status, createdAt: new Date(jobs[id].startedAt).toISOString(), horizonMonths: result.horizonMonths }
  }))
  if ((m = path.match(/^\/analysis-runs\/([^/]+)(?:\/([^/]+))?$/))) {
    const found = job(decode(m[1]))
    if (!found) return fail(404)
    const result = analysisResult(found, account)
    if (!m[2]) return ok(result)
    if (m[2] === 'cancel' && method === 'POST') {
      if (!['QUEUED', 'RUNNING', 'CANCELLED'].includes(result.status)) return fail(409)
      found.cancelled = true
      return ok(analysisResult(found, account))
    }
    if (m[2] === 'alternatives') return ok({ asOf: date, items: [{ id: found.id, name: 'Консервативный вариант', summary: 'Больше облигаций, ниже ожидаемый риск', eligible: false, details: [{ label: 'Доля облигаций', value: '70%' }, { label: 'Оценка риска', value: '−6%' }] }] })
    if (m[2] === 'outcome') {
      if (result.status !== 'READY') return fail(409)
      return ok({ title: 'Прогноз и фактический результат', asOf: result.asOf, source: fixtureSource, status: 'PENDING_OUTCOME', comparison: { period: result.forecast.period, forecast: result.forecast }, sections: [] })
    }
    if (m[2] === 'factors') return ok({ title: 'Факторы модели', asOf: date, source: fixtureSource, sections: [{ title: 'Вклад факторов', rows: [{ label: 'Историческая доходность', value: '+0,42', numeric: 0.42, context: 'Тестовое значение' }, { label: 'Волатильность', value: '−0,31', numeric: -0.31 }, { label: 'Корреляция активов', value: '+0,12', numeric: 0.12 }] }] })
    if (['explanation', 'sources', 'uncertainty', 'assumptions'].includes(m[2])) {
      return ok({ title: 'Тестовые данные снимка', asOf: date, source: fixtureSource, sections: [{ title: 'Сведения', text: 'Демонстрационный текст для проверки интерфейса.' }] })
    }
    return fail(404)
  }
  if (path === '/portfolios' && method === 'POST') {
    const cached = remembered(key && `portfolio:${key}`)
    if (cached) return ok(cached)
    const found = job(body.analysisId)
    if (!found) return fail(404)
    const result = analysisResult(found, account)
    if (result.status !== 'READY') return fail(409)
    const item = portfolios.find(record => record.analysisId === result.id) ?? savePortfolio(account, result)
    return remember(key && `portfolio:${key}`, { id: item.id })
  }
  if (path === '/portfolios') return ok(portfolios.filter(item => !item.archived))
  if ((m = path.match(/^\/portfolios\/([^/]+)\/valuations$/))) {
    const item = portfolio(decode(m[1]))
    if (!item) return fail(404)
    const count = periodPoints[query.get('period') ?? ''] ?? 30
    const points = item.valuationKzt === null ? [] : series(item.id, Math.min(count, 60), item.valuationKzt, 0.012).map(point => ({ date: point.date, valueKzt: Math.round(point.value) }))
    return ok({ points, asOf: item.asOf, source: fixtureSource })
  }
  if ((m = path.match(/^\/portfolios\/([^/]+)\/versions\/([^/]+)$/))) {
    const version = portfolio(decode(m[1]))?.versions.find(item => item.id === decode(m![2]))
    return version ? ok(version) : fail(404)
  }
  if ((m = path.match(/^\/portfolios\/([^/]+)\/history$/))) {
    const item = portfolio(decode(m[1]))
    return item ? ok(item.events) : fail(404)
  }
  if ((m = path.match(/^\/portfolios\/([^/]+)\/observation(?:\/(start|complete))?$/))) {
    const item = portfolio(decode(m[1]))
    if (!item) return fail(404)
    const canStart = Boolean(!item.archived && item.analysisId && item.valuationKzt !== null)
    const observation: Observation = item.observation ?? {
      status: 'NOT_STARTED', asOf: item.asOf, startKzt: null, currentKzt: null, horizonMonths: item.horizonMonths ?? null,
      startedAt: null, analysisId: item.analysisId, canStart,
      note: canStart ? 'Тестовый эксперимент с виртуальной стоимостью.' : 'Для запуска нужен сохранённый тестовый сценарий с начальной оценкой.',
    }
    if (!m[2] && method === 'GET') return ok(observation)
    if (!m[2] || method !== 'POST') return fail(405)
    const cacheKey = key && `observation:${item.id}:${m[2]}:${key}`
    const cached = remembered(cacheKey)
    if (cached) return ok(cached)
    const starting = m[2] === 'start'
    const allowed = starting ? observation.status === 'NOT_STARTED' && observation.canStart : observation.status === 'ACTIVE' && observation.canComplete
    if (!allowed) return fail(409)
    const timestamp = new Date().toISOString()
    item.observation = {
      ...observation, status: starting ? 'ACTIVE' : 'COMPLETE', startedAt: starting ? timestamp : observation.startedAt,
      currentKzt: item.valuationKzt, startKzt: starting ? item.valuationKzt : observation.startKzt,
      canStart: false, canComplete: starting,
    }
    item.events.unshift({ id: uuid(), date: timestamp, title: starting ? 'Тестовое наблюдение начато' : 'Тестовое наблюдение завершено', description: 'Сохранено состояние виртуального эксперимента.', analysisId: item.analysisId })
    return remember(cacheKey, item.observation)
  }
  if (method === 'POST' && (m = path.match(/^\/portfolios\/([^/]+)\/archive$/))) {
    const item = portfolio(decode(m[1]))
    if (!item) return fail(404)
    item.archived = true
    return ok()
  }
  if ((m = path.match(/^\/portfolios\/([^/]+)\/optimizations$/)) && method === 'POST') {
    const item = portfolio(decode(m[1]))
    if (!item) return fail(404)
    const cacheKey = key && `optimization:${item.id}:${key}`
    const cached = remembered(cacheKey)
    if (cached) return ok(cached)
    if (item.archived || item.versionId !== body.versionId) return fail(409)
    const usable = item.holdings.length >= 2 && item.valuationKzt !== null && body.maxTurnoverPercent !== 0
    const equal = Math.round(10000 / item.holdings.length) / 100
    const response = usable ? {
      id: uuid(), status: 'READY', summary: 'Тестовое сравнение с равными долями.', canSave: true,
      comparison: [{ label: 'Оценка риска', before: '−10%', proposed: '−8%' }, { label: 'Ожидаемая доходность', before: '6,1%', proposed: '5,7%' }],
      changes: item.holdings.map(position => ({ ticker: position.ticker, logoUrl: position.logoUrl, before: position.weightPercent, proposed: equal })),
    } : { id: uuid(), status: 'INSUFFICIENT_DATA', reason: 'В этой тестовой конфигурации нет варианта для сравнения.', canSave: false }
    account.optimizations.push({ portfolioId: item.id, baseVersionId: item.versionId, response })
    return remember(cacheKey, response)
  }
  if ((m = path.match(/^\/portfolios\/([^/]+)\/optimizations\/([^/]+)(\/save)?$/))) {
    const item = portfolio(decode(m[1]))
    const optimization = item && account.optimizations.find(entry => entry.portfolioId === item.id && entry.response.id === decode(m![2]))
    if (!item || !optimization) return fail(404)
    if (!m[3]) return ok(optimization.response)
    const cacheKey = key && `optimization-save:${item.id}:${optimization.response.id}:${key}`
    const cached = remembered(cacheKey)
    if (cached) return ok(cached)
    if (item.archived || optimization.response.status !== 'READY' || item.versionId !== optimization.baseVersionId) return fail(409)
    const newWeights = new Map<string, number>(optimization.response.changes.map((position: Body) => [position.ticker, position.proposed]))
    const valuation = item.valuationKzt ?? 0
    item.holdings = item.holdings.map(position => {
      const weightPercent = newWeights.get(position.ticker) ?? position.weightPercent ?? 0
      return { ...position, weightPercent, valueKzt: valuation * weightPercent / 100 }
    })
    item.versionId = uuid()
    const createdAt = new Date().toISOString()
    item.versions.push({ id: item.versionId, createdAt, name: item.name, holdings: structuredClone(item.holdings), asOf: item.asOf })
    item.events.unshift({ id: uuid(), date: createdAt, title: 'Тестовая версия оптимизации', description: 'Веса изменены в демо-режиме.', versionId: item.versionId })
    return remember(cacheKey, { id: item.id })
  }
  if ((m = path.match(/^\/portfolios\/([^/]+)$/))) {
    const item = portfolio(decode(m[1]))
    if (!item) return fail(404)
    if (method === 'PATCH') { if (item.archived) return fail(409); item.name = body.name }
    return ok(item)
  }
  if (path === '/notification-settings' && method === 'GET') return ok(account.notificationSettings)
  if (path === '/notification-settings' && method === 'PUT') {
    const categories = account.notificationSettings.categories
    if (!Array.isArray(body.categories) || body.categories.some((item: Body) => typeof item?.id !== 'string' || typeof item?.enabled !== 'boolean' || !categories.some(category => category.available && category.id === item.id))) return fail(400)
    account.notificationSettings = { ...account.notificationSettings, categories: categories.map(category => {
      const update = (body.categories as Body[]).find(item => item.id === category.id)
      return update && category.available ? { ...category, enabled: update.enabled } : category
    }) }
    return ok(account.notificationSettings)
  }
  if (path === '/alerts') return ok(portfolios.filter(item => item.analysisId).map(item => ({
    id: item.id, title: 'Тестовый срез портфеля', text: 'Виртуальная оценка доступна в карточке портфеля.',
    createdAt: item.asOf, read: account.acknowledgedAlerts.includes(item.id), actionPath: `/portfolios/${item.id}`,
  })))
  if ((m = path.match(/^\/alerts\/([^/]+)\/acknowledge$/)) && method === 'POST') {
    const item = portfolio(decode(m[1]))
    if (!item?.analysisId) return fail(404)
    if (!account.acknowledgedAlerts.includes(item.id)) account.acknowledgedAlerts.push(item.id)
    return ok()
  }
  if (path === '/imports' && method === 'POST') {
    const draft: ImportDraft = { id: uuid(), asOf: date, warning: 'Демо-режим показывает заранее заданные строки и не разбирает файл.', rows: [{ id: 'row1', ticker: 'VOO', logoUrl: quote.logoUrl, quantity: 2, status: 'OK' }, { id: 'row2', ticker: 'UNKNOWN', quantity: 1, status: 'UNKNOWN', message: 'Пример ошибки распознавания' }] }
    account.imports.push(draft)
    return ok(draft)
  }
  if (method === 'PATCH' && (m = path.match(/^\/imports\/([^/]+)\/rows\/([^/]+)$/))) {
    const draft = account.imports.find(item => item.id === decode(m![1]))
    const row = draft?.rows.find(item => item.id === decode(m![2]))
    if (!draft || !row) return fail(404)
    const instrument = instrumentByTicker.get(body.ticker)
    if (!instrument || draft.rows.some(item => item !== row && item.ticker === body.ticker)) return fail(422)
    if (draft.portfolioId) return fail(409)
    Object.assign(row, { ticker: instrument.ticker, logoUrl: instrument.logoUrl, status: 'OK', message: 'Тестовое исправление' })
    return ok(draft)
  }
  if (method === 'POST' && (m = path.match(/^\/imports\/([^/]+)\/confirm$/))) {
    const draft = account.imports.find(item => item.id === decode(m![1]))
    if (!draft) return fail(404)
    if (draft.portfolioId) return ok({ portfolioId: draft.portfolioId })
    if (draft.rows.some(row => row.status !== 'OK' || !(row.quantity > 0))) return fail(422)
    const holdings: Holding[] = draft.rows.map(row => ({ ticker: row.ticker, logoUrl: row.logoUrl, quantity: row.quantity, weightPercent: null, name: instrumentByTicker.get(row.ticker)?.name, valueKzt: null }))
    const item: Portfolio = { id: uuid(), name: 'Тестовый импорт', valuationKzt: null, asOf: date, changePercent: null, period: null, versionId: uuid(), holdings, risk: [], diversification: [], attribution: [], events: [], versions: [] }
    item.versions.push({ id: item.versionId, createdAt: date, name: item.name, holdings: structuredClone(holdings), asOf: date })
    item.events.push({ id: uuid(), date, title: 'Тестовый импорт позиций', description: 'Сохранены проверенные позиции.', versionId: item.versionId })
    portfolios.unshift(item)
    draft.portfolioId = item.id
    return ok({ portfolioId: item.id })
  }
  if (path === '/connections/paper') return ok({ status: 'UNAVAILABLE', asOf: null, message: 'Демо-режим не подключает брокера.' })
  if (/^\/(service|methodology)\/[^/]+$/.test(path)) return ok(serviceInfo())
  if (path === '/report-previews' && method === 'POST') {
    const found = job(body.runId)
    if (!found) return fail(404)
    const cached = remembered(key && `preview:${key}`)
    if (cached) return ok(cached)
    const result = analysisResult(found, account)
    if (['QUEUED', 'RUNNING', 'CANCELLED', 'FAILED'].includes(result.status)) return fail(409)
    const allowed: PdfSection[] = ['allocation', 'risk', 'scenarios', 'explanation', 'sources']
    if (!Array.isArray(body.sections) || !body.sections.length || body.sections.some((section: string) => !allowed.includes(section as PdfSection))) return fail(400)
    const preview: Preview = { id: uuid(), runId: found.id, asOf: result.asOf, warning: 'PDF содержит тестовый снимок сценария.', sections: [...new Set<PdfSection>(body.sections)] }
    account.previews.push(preview)
    return remember(key && `preview:${key}`, previewView(account, preview))
  }
  if ((m = path.match(/^\/report-previews\/([^/]+)$/))) {
    const preview = account.previews.find(item => item.id === decode(m![1]))
    return preview ? ok(previewView(account, preview)) : fail(404)
  }
  if (path === '/reports' && method === 'POST') {
    const preview = account.previews.find(item => item.id === body.previewId)
    if (!preview) return fail(404)
    const cached = remembered(key && `report:${key}`)
    if (cached) return ok(cached)
    const id = uuid()
    account.reports.push({ id, status: 'READY', fileName: 'test-scenario.pdf', generatedAt: new Date().toISOString(), asOf: preview.asOf, previewId: preview.id, readyAt: Date.now() + REPORT_DELAY_MS })
    return remember(key && `report:${key}`, { id, status: 'QUEUED' })
  }
  if ((m = path.match(/^\/reports\/([^/]+)$/))) {
    const entry = account.reports.find(item => item.id === decode(m![1]))
    if (!entry) return fail(404)
    if (Date.now() < entry.readyAt) return ok({ id: entry.id, status: 'RUNNING' })
    const preview = account.previews.find(item => item.id === entry.previewId)
    const file = preview && pdfFor(account, preview)
    const { readyAt: _readyAt, previewId: _previewId, ...report } = entry
    void _readyAt; void _previewId
    return ok({ ...report, downloadUrl: file?.url, sizeBytes: file?.size })
  }
  return { status: 404, body: { message: 'Демо-обработчик отсутствует' } }
}

function pdfFor(account: Account, preview: Preview) {
  const found = account.jobs[preview.runId]
  if (!found) return undefined
  const blob = buildTestPdf(snapshot(found, analysisResult(found).status) as Parameters<typeof buildTestPdf>[0], preview.sections)
  return { url: fileUrl(preview.id, () => blob), size: blob.size }
}

function previewView(account: Account, preview: Preview) {
  const { sections: _sections, ...rest } = preview
  void _sections
  return { ...rest, previewUrl: pdfFor(account, preview)?.url ?? null }
}
