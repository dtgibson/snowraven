// Catches a lazy part of the setup flow that failed to load (first-run-setup-
// flow schema.md section 9) and draws the given fallback in its place. The
// host's exit is outside every such boundary, so it stays present. Entry-safe.

import { Component, type ReactNode } from 'react'

interface Props {
  fallback: ReactNode
  children: ReactNode
}

export class SetupLoadBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
