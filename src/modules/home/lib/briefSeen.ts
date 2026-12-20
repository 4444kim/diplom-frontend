const STORAGE_KEY = 'investment-dss.brief-seen'

export const isBriefSeen = (key: string | null) =>
	!key || localStorage.getItem(STORAGE_KEY) === key

export const markBriefSeen = (key: string | null) => {
	if (key) localStorage.setItem(STORAGE_KEY, key)
}
