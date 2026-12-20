import { installAgentBridge } from '@/lib/agent-bridge/install'

import { renderWindow } from '../windows/renderWindow'
import { Styleguide } from './Styleguide'

/*
 * A page of its own, at /styleguide.html on the dev server. Vite only builds
 * index.html, so it isn't in a release.
 */
void renderWindow(<Styleguide />)
installAgentBridge()
