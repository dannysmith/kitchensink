import { connectQuit } from '@/lib/before-quit'
import { commands } from '@/lib/bindings'
import { checkForUpdatesSoon } from '@/stores/updateStore'

import { renderWindow } from '../renderWindow'
import { Layout } from './Layout'

void connectQuit()
checkForUpdatesSoon()
// It's hidden until then, so nothing half-drawn is ever seen
void renderWindow(<Layout />, () => void commands.showMainWindow())
if (import.meta.env.DEV) void import('./dev')
