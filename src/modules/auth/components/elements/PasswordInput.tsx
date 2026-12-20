import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from '@/shared/components/ui/input-group'

export function PasswordInput(props: Omit<ComponentProps<'input'>, 'type'>) {
	const [visible, setVisible] = useState(false)
	return (
		<InputGroup>
			<InputGroupInput
				type={visible ? 'text' : 'password'}
				{...props}
			/>
			<InputGroupAddon align="inline-end">
				<InputGroupButton
					size="icon-sm"
					aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
					onClick={() => setVisible((value) => !value)}
				>
					{visible ? <EyeOff /> : <Eye />}
				</InputGroupButton>
			</InputGroupAddon>
		</InputGroup>
	)
}
