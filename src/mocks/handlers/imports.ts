import type { ImportRowResponse } from '@/shared/api/contract'
import { z } from 'zod'
import { findInstrument } from '../data/instruments'
import { priceOn } from '../data/market'
import { db } from '../db/store'
import { pushAlert } from '../engine/factory'
import { createVersion } from '../engine/portfolio'
import { fxOn } from '../data/market'
import { nowIso, today } from '../lib/dates'
import { fail, notFound, ok } from '../lib/http'
import { idempotent } from '../lib/idempotency'
import { omit } from '../lib/object'
import { uuid } from '../lib/random'
import { route, type Context } from '../lib/router'
import { parseBody } from '../lib/validate'
import type { ImportRecord } from '../db/types'

const MAX_ROWS = 50

const createImport = z.object({
	file_name: z.string().min(1).max(200),
	content: z
		.string()
		.min(1, 'Файл пустой')
		.max(100_000, 'Файл слишком большой'),
})
const updateRow = z.object({
	ticker: z.string().trim().min(1).optional(),
	quantity: z.string().trim().optional(),
})
const confirmImport = z.object({
	name: z.string().trim().min(1).max(80).optional(),
})

function rowIssue(
	row: ImportRowResponse,
	rows: ImportRowResponse[],
): ImportRowResponse['issue'] {
	if (!row.ticker || !findInstrument(row.ticker)) return 'UNKNOWN_TICKER'
	const quantity = Number(row.quantity)
	if (!row.quantity || !Number.isFinite(quantity) || quantity <= 0)
		return 'INVALID_QUANTITY'
	if (
		rows.some(
			(other) =>
				other.id !== row.id &&
				other.line < row.line &&
				other.ticker === row.ticker,
		)
	)
		return 'DUPLICATE_TICKER'
	return null
}

function recount(record: ImportRecord) {
	record.rows = record.rows.map((row) => ({
		...row,
		issue: rowIssue(row, record.rows),
	}))
	record.issues_count = record.rows.filter((row) => row.issue).length
	record.valid_count = record.rows.length - record.issues_count
	return omit(record, ['user_id'])
}

function parseCsv(content: string): ImportRowResponse[] {
	return content
		.split(/\r?\n/)
		.map((line, index) => ({
			line: index + 1,
			cells: line.split(/[;,\t]/).map((cell) => cell.trim()),
		}))
		.filter(({ cells }) => cells.some(Boolean))
		.filter(
			({ cells, line }) =>
				!(line === 1 && /ticker|тикер/i.test(cells[0] ?? '')),
		)
		.slice(0, MAX_ROWS)
		.map(({ line, cells }) => {
			const raw = cells[0] ?? ''
			const ticker = raw.toUpperCase()
			return {
				id: uuid(),
				line,
				raw_ticker: raw,
				ticker: findInstrument(ticker)?.ticker ?? null,
				quantity: cells[1]?.replace(',', '.') || null,
				issue: null,
			}
		})
}

function ownedImport(context: Context, id = context.params.importId) {
	return (
		db.imports.find(
			(item) => item.id === id && item.user_id === context.user.id,
		) ?? notFound('IMPORT_NOT_FOUND', 'Импорт не найден')
	)
}

function rowOwner(context: Context) {
	const record = db.imports.find(
		(item) =>
			item.user_id === context.user.id &&
			item.rows.some((row) => row.id === context.params.rowId),
	)
	if (!record) return notFound('IMPORT_ROW_NOT_FOUND', 'Строка не найдена')
	if (record.status === 'CONFIRMED')
		fail(409, 'IMPORT_CONFIRMED', 'Импорт уже подтверждён')
	return record
}

export const importRoutes = [
	route('POST', '/imports', (context) => {
		const input = parseBody(createImport, context.body)
		const rows = parseCsv(input.content)
		if (!rows.length)
			fail(422, 'VALIDATION_FAILED', 'В файле нет строк с позициями', 'content')
		const record: ImportRecord = {
			id: uuid(),
			user_id: context.user.id,
			file_name: input.file_name,
			status: 'REVIEW',
			rows,
			valid_count: 0,
			issues_count: 0,
			portfolio_id: null,
			created_at: nowIso(),
		}
		db.imports.push(record)
		return ok(recount(record), 201)
	}),
	route('GET', '/imports/:importId', (context) =>
		ok(recount(ownedImport(context))),
	),
	route('PATCH', '/import-rows/:rowId', (context) => {
		const input = parseBody(updateRow, context.body)
		const record = rowOwner(context)
		record.rows = record.rows.map((row) =>
			row.id === context.params.rowId
				? {
						...row,
						ticker: input.ticker
							? (findInstrument(input.ticker)?.ticker ??
								input.ticker.toUpperCase())
							: row.ticker,
						quantity: input.quantity?.replace(',', '.') ?? row.quantity,
					}
				: row,
		)
		return ok(recount(record))
	}),
	route('DELETE', '/import-rows/:rowId', (context) => {
		const record = rowOwner(context)
		record.rows = record.rows.filter((row) => row.id !== context.params.rowId)
		return ok(recount(record))
	}),
	route('POST', '/imports/:importId/confirm', (context) => {
		const input = parseBody(confirmImport, context.body)
		const record = ownedImport(context)
		const response = idempotent(context, `import-confirm:${record.id}`, () => {
			recount(record)
			if (record.status === 'CONFIRMED')
				fail(409, 'IMPORT_CONFIRMED', 'Импорт уже подтверждён')
			if (record.issues_count > 0 || record.valid_count === 0)
				fail(
					422,
					'IMPORT_HAS_ISSUES',
					'Исправьте или удалите строки с ошибками',
				)
			const date = today()
			const fx = fxOn(date)
			const values = record.rows.map(
				(row) => Number(row.quantity) * priceOn(row.ticker ?? '', date) * fx,
			)
			const total = values.reduce((sum, value) => sum + value, 0)
			const portfolioId = uuid()
			db.portfolios.push({
				id: portfolioId,
				user_id: context.user.id,
				name: input.name ?? record.file_name.replace(/\.[^.]+$/, ''),
				status: 'ACTIVE',
				created_at: nowIso(),
				archived_at: null,
				origin_analysis_run_id: null,
				observation: {
					status: 'NOT_STARTED',
					started_on: null,
					horizon_months: null,
					completed_on: null,
					start_value_kzt: null,
					end_value_kzt: null,
				},
			})
			db.versions.push(
				createVersion({
					portfolioId,
					version: 1,
					source: 'IMPORT',
					capitalKzt: total,
					pricedOn: date,
					weights: record.rows.map((row, index) => ({
						ticker: row.ticker ?? '',
						weight: total ? (values[index] ?? 0) / total : 0,
					})),
					horizonMonths: 12,
				}),
			)
			record.status = 'CONFIRMED'
			record.portfolio_id = portfolioId
			pushAlert(db, {
				userId: context.user.id,
				category: 'PORTFOLIO',
				kind: 'portfolio.imported',
				title: `Импортирован портфель из файла ${record.file_name}`,
				target: { type: 'portfolio', id: portfolioId },
				createdAt: nowIso(),
			})
			return omit(record, ['user_id'])
		})
		return ok(response)
	}),
]
