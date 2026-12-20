export const kzt = (value: number) => value.toFixed(2)

export const usd = (value: number) => value.toFixed(4)

export const quantity = (value: number) => value.toFixed(6)

export const round = (value: number, digits = 2) =>
	Math.round(value * 10 ** digits) / 10 ** digits

export const sum = (values: number[]) =>
	values.reduce((total, value) => total + value, 0)
