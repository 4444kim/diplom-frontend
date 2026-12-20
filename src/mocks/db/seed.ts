import { DEMO_ACCOUNTS } from '@/shared/config/demo'
import {
	buildPortfolio,
	buildProfile,
	buildRun,
	defaultSettings,
	pushAlert,
} from '../engine/factory'
import { optimise } from '../engine/optimization'
import { createVersion, currentVersion, valueOn } from '../engine/portfolio'
import { findInstrument } from '../data/instruments'
import { businessDaysAgo, timestamp } from '../lib/dates'
import { kzt, round } from '../lib/money'
import { uuid } from '../lib/random'
import type { MockDb } from './types'

export function seed(version: number): MockDb {
	const db: MockDb = {
		version,
		users: [],
		refresh: {},
		access: {},
		profiles: [],
		watchlist: {},
		runs: [],
		portfolios: [],
		versions: [],
		optimizations: [],
		alerts: [],
		settings: {},
		reports: [],
		imports: [],
		idempotency: {},
	}
	const accounts = DEMO_ACCOUNTS.map((account) => ({
		id: uuid(),
		login: account.login,
		email: account.email,
		password: account.password,
		role: account.role,
		created_at: timestamp(businessDaysAgo(300)),
	}))
	db.users.push(...accounts)
	for (const account of accounts) db.settings[account.id] = defaultSettings()
	const userId =
		accounts.find((account) => account.role === 'INVESTOR')?.id ?? uuid()
	db.watchlist[userId] = ['NVDA', 'QQQ', 'GLD']

	const firstDay = businessDaysAgo(290)
	const first = buildProfile(
		userId,
		1,
		{
			capital_kzt: 1_500_000,
			reserve_kzt: 0,
			horizon_months: 6,
			max_loss_pct: 12,
			instrument_types: ['ETF'],
		},
		timestamp(firstDay, 9),
	)
	const firstRun = buildRun({
		profile: first,
		asOf: firstDay,
		createdAt: timestamp(firstDay, 9),
	})

	const strictDay = businessDaysAgo(95)
	const strict = buildProfile(
		userId,
		2,
		{
			capital_kzt: 3_000_000,
			reserve_kzt: 500_000,
			horizon_months: 12,
			max_loss_pct: 2,
			instrument_types: ['STOCK', 'ETF'],
		},
		timestamp(strictDay, 9),
	)
	const strictRun = buildRun({
		profile: strict,
		asOf: strictDay,
		createdAt: timestamp(strictDay, 9),
	})

	const mainDay = businessDaysAgo(90)
	const main = buildProfile(
		userId,
		3,
		{
			capital_kzt: 3_000_000,
			reserve_kzt: 500_000,
			horizon_months: 24,
			max_loss_pct: 15,
			target_annual_pct: 9,
			instrument_types: ['STOCK', 'ETF'],
			goal: 'BEAT_DEPOSIT',
			loss_capacity: 'MEDIUM',
			risk_willingness: 'MEDIUM',
		},
		timestamp(mainDay, 9),
	)
	const mainRun = buildRun({
		profile: main,
		asOf: mainDay,
		createdAt: timestamp(mainDay, 11),
	})

	db.profiles.push(first, strict, main)
	db.runs.push(firstRun, strictRun, mainRun)

	const { portfolio, version: base } = buildPortfolio(db, {
		run: mainRun,
		name: 'Основной портфель',
		createdAt: timestamp(mainDay, 12),
		pricedOn: mainDay,
	})
	portfolio.observation = {
		status: 'ACTIVE',
		started_on: mainDay,
		horizon_months: 24,
		completed_on: null,
		start_value_kzt: round(valueOn(base, mainDay), 2),
		end_value_kzt: null,
	}

	const optimizationDay = businessDaysAgo(30)
	const baseValue = valueOn(base, optimizationDay)
	const outcome = optimise({
		objective: 'BALANCED',
		maxWeightPct: 30,
		maxLossPct: main.max_loss_pct,
		horizonMonths: main.horizon_months,
		baseValueKzt: baseValue,
		current: base.positions.map((position) => ({
			ticker: position.ticker,
			name: findInstrument(position.ticker)?.name ?? position.ticker,
			weight: position.weight,
		})),
	})
	const optimizationId = uuid()
	const optimized = createVersion({
		portfolioId: portfolio.id,
		version: 2,
		source: 'OPTIMIZATION',
		capitalKzt: baseValue,
		pricedOn: optimizationDay,
		weights: outcome.changes.map((change) => ({
			ticker: change.ticker,
			weight: change.proposed_weight,
		})),
		horizonMonths: main.horizon_months,
		optimizationRunId: optimizationId,
		createdAt: timestamp(optimizationDay, 15),
	})
	optimized.capital_kzt = base.capital_kzt
	db.versions.push(optimized)
	db.optimizations.push({
		id: optimizationId,
		user_id: userId,
		portfolio_id: portfolio.id,
		base_version_id: base.id,
		objective: 'BALANCED',
		final_status: outcome.status,
		finishes_at: timestamp(optimizationDay, 14),
		reason_code: outcome.reasonCode,
		as_of: optimizationDay,
		max_loss_pct: main.max_loss_pct,
		max_weight_pct: 30,
		base_value_kzt: kzt(baseValue),
		changes: outcome.changes,
		metrics_before: outcome.metricsBefore,
		metrics_after: outcome.metricsAfter,
		turnover_pct: outcome.turnoverPct,
		turnover_kzt: outcome.turnoverKzt,
		model_version: mainRun.model_version,
		is_test: true,
		saved_version_id: optimized.id,
		created_at: timestamp(optimizationDay, 14),
		finished_at: timestamp(optimizationDay, 14),
	})

	pushAlert(db, {
		userId,
		category: 'ANALYSIS',
		kind: 'analysis.ready',
		title: 'Анализ готов: найден подходящий портфель',
		target: { type: 'analysis', id: firstRun.id },
		createdAt: firstRun.finished_at ?? firstRun.created_at,
		read: true,
	})
	pushAlert(db, {
		userId,
		category: 'ANALYSIS',
		kind: 'analysis.infeasible',
		title: 'Портфель не найден при лимите потерь 2%',
		target: { type: 'analysis', id: strictRun.id },
		reasonCode: strictRun.reason_code,
		createdAt: strictRun.finished_at ?? strictRun.created_at,
		read: true,
	})
	pushAlert(db, {
		userId,
		category: 'ANALYSIS',
		kind: 'analysis.ready',
		title: 'Анализ готов: найден подходящий портфель',
		target: { type: 'analysis', id: mainRun.id },
		createdAt: mainRun.finished_at ?? mainRun.created_at,
		read: true,
	})
	pushAlert(db, {
		userId,
		category: 'PORTFOLIO',
		kind: 'optimization.ready',
		title: 'Оптимизация «Сбалансированная» готова',
		target: { type: 'optimization', id: optimizationId },
		createdAt: timestamp(optimizationDay, 14),
		read: true,
	})
	pushAlert(db, {
		userId,
		category: 'PORTFOLIO',
		kind: 'portfolio.version_saved',
		title: 'Сохранена версия 2 портфеля «Основной портфель»',
		target: { type: 'portfolio', id: portfolio.id },
		createdAt: timestamp(optimizationDay, 15),
	})
	pushAlert(db, {
		userId,
		category: 'PORTFOLIO',
		kind: 'portfolio.daily_change',
		title: 'Стоимость портфеля обновлена по ценам закрытия',
		target: { type: 'portfolio', id: portfolio.id },
		createdAt: timestamp(businessDaysAgo(0), 8),
	})

	if (!currentVersion(portfolio.id, db.versions)) throw new Error('Seed failed')
	return db
}
