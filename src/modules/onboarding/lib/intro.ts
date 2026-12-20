const STORAGE_KEY = 'investment-dss.intro-seen'

export const isIntroSeen = () => localStorage.getItem(STORAGE_KEY) === '1'

export const markIntroSeen = () => localStorage.setItem(STORAGE_KEY, '1')
