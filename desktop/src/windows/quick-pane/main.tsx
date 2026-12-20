import { renderWindow } from '../renderWindow'
import { QuickPane } from './QuickPane'

// Rust shows and hides it, so it has nothing to do once it's drawn
void renderWindow(<QuickPane />)
if (import.meta.env.DEV) void import('./dev')
