import { renderWindow } from '../renderWindow'
import { Layout } from './Layout'

renderWindow(<Layout />)
if (import.meta.env.DEV) void import('./dev')
