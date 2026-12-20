import { z } from 'zod'
import { db } from '../db/store'
import { reportDocument } from '../engine/report'
import { runStatus, runView } from '../engine/runs'
import { nowIso } from '../lib/dates'
import { fail, notFound, ok } from '../lib/http'
import { idempotent } from '../lib/idempotency'
import { omit } from '../lib/object'
import { ownedRun } from '../lib/owned'
import { uuid } from '../lib/random'
import { route, type Context } from '../lib/router'
import { parseBody } from '../lib/validate'

const reportRequest = z.object({
	analysis_run_id: z.uuid(),
	sections: z
		.array(
			z.enum([
				'SUMMARY',
				'ALLOCATION',
				'RISK',
				'EXPLANATION',
				'ALTERNATIVES',
				'METHODOLOGY',
			]),
		)
		.min(1, 'Выберите хотя бы один раздел'),
})

function document(context: Context) {
	const input = parseBody(reportRequest, context.body)
	const run = ownedRun(context, input.analysis_run_id)
	if (runStatus(run) !== 'READY')
		fail(409, 'RUN_NOT_READY', 'Отчёт доступен только для готового анализа')
	return {
		input,
		document: reportDocument(runView(run, db.portfolios), input.sections),
	}
}

export const reportRoutes = [
	route('POST', '/reports/preview', (context) =>
		ok(document(context).document),
	),
	route('POST', '/reports', (context) => {
		const report = idempotent(context, 'reports', () => {
			const { input, document: content } = document(context)
			const record = {
				id: uuid(),
				user_id: context.user.id,
				analysis_run_id: input.analysis_run_id,
				sections: input.sections,
				created_at: nowIso(),
				document: content,
			}
			db.reports.push(record)
			return omit(record, ['user_id'])
		})
		return ok(report, 201)
	}),
	route('GET', '/reports/:reportId', ({ params, user }) => {
		const report =
			db.reports.find(
				(item) => item.id === params.reportId && item.user_id === user.id,
			) ?? notFound('REPORT_NOT_FOUND', 'Отчёт не найден')
		return ok(omit(report, ['user_id']))
	}),
]
