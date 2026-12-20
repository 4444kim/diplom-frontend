// Demo-only PDF. All content is ASCII, so string length equals byte length.
export interface PdfSnapshot {
  id: string
  status: string
  amountKzt: number
  horizonMonths: number
  maxLossPercent: number
  asOf: string
  allocation?: { asset: string; weightPercent: number }[]
}

export type PdfSection = 'allocation' | 'risk' | 'scenarios' | 'explanation' | 'sources'

const pdfString = (value: unknown) => String(value).replace(/[^\x20-\x7E]/g, '?').replace(/[\\()]/g, '\\$&')

export function buildTestPdf(result: PdfSnapshot, sections: PdfSection[]): Blob {
  const blocks: Record<PdfSection, string[]> = {
    allocation: ['Allocation', ...(result.allocation?.map(item => `${item.asset}   ${item.weightPercent}%`) ?? ['No allocation for this outcome.'])],
    risk: ['Risk', `Input loss limit: ${result.maxLossPercent}% (not a guarantee)`],
    scenarios: ['Scenarios', 'Stress scenarios were not calculated by this fixture.'],
    explanation: ['Explanation', 'The snapshot demonstrates the application workflow.'],
    sources: ['Sources', `Test fixture. Data date: ${result.asOf}`],
  }
  const lines = [
    'INVESTMENT DSS | TEST DATA',
    'Virtual scenario snapshot',
    `Outcome: ${result.status}`,
    `Capital: ${result.amountKzt} KZT | Horizon: ${result.horizonMonths} months`,
    `Snapshot: ${result.id}`,
    ...sections.flatMap(section => ['', ...blocks[section]]),
  ]
  const content = `BT /F1 13 Tf 18 TL 42 790 Td ${lines.map(line => `(${pdfString(line)}) Tj`).join(' T* ')} ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  for (const [index, object] of objects.entries()) {
    offsets.push(pdf.length)
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  }
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new Blob([pdf], { type: 'application/pdf' })
}
