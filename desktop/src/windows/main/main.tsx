import { connectQuit } from '@/lib/before-quit'
import { commands } from '@/lib/bindings'

import { renderWindow } from '../renderWindow'
import { Layout } from './Layout'

void connectQuit()
// It's hidden until then, so nothing half-drawn is ever seen
void renderWindow(<Layout />, () => void commands.showMainWindow())
if (import.meta.env.DEV) void import('./dev')
