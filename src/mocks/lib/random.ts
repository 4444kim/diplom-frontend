export function seededRandom(seedText: string) {
	let seed = 2166136261
	for (const char of seedText) {
		seed ^= char.charCodeAt(0)
		seed = Math.imul(seed, 16777619)
	}
	return () => {
		seed |= 0
		seed = (seed + 0x6d2b79f5) | 0
		let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
		value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296
	}
}

export function normal(random: () => number) {
	const u = Math.max(random(), Number.EPSILON)
	const v = random()
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export const uuid = () => crypto.randomUUID()
