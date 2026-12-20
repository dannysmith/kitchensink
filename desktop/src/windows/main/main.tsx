import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '@/App.css'
import { Providers } from '@/components/Providers'

import { Layout } from './Layout'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <Layout />
    </Providers>
  </StrictMode>
)
