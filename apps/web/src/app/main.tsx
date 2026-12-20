import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { sessionChangeKey } from '../features/auth/auth.api'
import { SESSION_UNAUTHORIZED_EVENT } from '../shared/api/http'
import '../shared/theme/base.css'

document.documentElement.dataset.mockData = 'true'

const root = document.getElementById('root')
if (!root) throw new Error('Application root is missing')

const client = new QueryClient({ defaultOptions: { mutations: { networkMode: 'always' } } })
window.addEventListener('storage', event => {
  if (event.key === sessionChangeKey) window.location.reload()
})
window.addEventListener(SESSION_UNAUTHORIZED_EVENT, () => {
  void client.invalidateQueries({ queryKey: ['session'] }, { cancelRefetch: false })
})

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
