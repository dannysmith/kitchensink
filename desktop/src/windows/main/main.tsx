import { renderWindow } from '../renderWindow'
import { Layout } from './Layout'

void renderWindow(<Layout />)
if (import.meta.env.DEV) void import('./dev')
