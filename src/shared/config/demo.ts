export interface DemoAccount {
	role: 'INVESTOR' | 'ADMIN'
	label: string
	login: string
	email: string
	password: string
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
	{
		role: 'INVESTOR',
		label: 'Инвестор',
		login: 'investor',
		email: 'investor@example.com',
		password: 'test',
	},
	{
		role: 'ADMIN',
		label: 'Администратор',
		login: 'admin',
		email: 'admin@example.com',
		password: 'test',
	},
]
