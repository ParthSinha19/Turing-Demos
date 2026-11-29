import { Component, type ReactNode } from "react";

interface State {
  hasError: boolean;
}

export class GameErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch(error: unknown, info: unknown) {
    console.error("Wild Detectives error:", error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="wd-loading-screen wd-parchment">
          <div className="wd-owl-bob">🦉</div>
          <h2 className="wd-panel-title">Oliver tripped over a root!</h2>
          <p className="wd-prompt-text">
            Let&apos;s tidy up our field notes and head back into the sanctuary.
          </p>
          <button className="wd-btn wd-btn-brass" onClick={() => window.location.reload()}>
            Reload the Sanctuary
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
