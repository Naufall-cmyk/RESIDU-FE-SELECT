import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "../ui/Button";

interface Props {
  children: ReactNode;
  onFallback?: () => void;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep error boundary concise without noisy globals
    void error;
    void info;
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="state-box error"
          style={{ height: "100%", borderRadius: 16, border: "none" }}
          role="alert"
        >
          <div className="state-icon">
            <AlertTriangle size={20} />
          </div>
          <h3 className="state-title">3D Renderer Unavailable</h3>
          <p className="state-desc">
            {this.state.errorMessage ||
              "The WebGL context could not be initialized. You can continue selecting J1–J5 and inspecting every process unit below."}
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => this.setState({ hasError: false, errorMessage: "" })}
            >
              Retry Renderer
            </Button>
            {this.props.onFallback && (
              <Button
                variant="ghost"
                size="sm"
                onClick={this.props.onFallback}
              >
                Use 2D Schematic List
              </Button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
