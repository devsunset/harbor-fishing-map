import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean }

/** 렌더링 중 예기치 못한 오류가 나도 빈 화면 대신 복구 안내를 보여 준다. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[harbor-fishing-map] 화면 렌더링 오류', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="fatal-error" role="alert">
        <span className="fatal-error-mark" aria-hidden="true">⚓</span>
        <h1>전국 어항 지도를 표시하지 못했습니다</h1>
        <p>일시적인 오류가 발생했습니다. 다시 시도하거나 페이지를 새로고침해 주세요.</p>
        <div className="fatal-error-actions">
          <button type="button" onClick={() => this.setState({ hasError: false })}>다시 시도</button>
          <button type="button" className="primary" onClick={() => window.location.reload()}>새로고침</button>
        </div>
      </div>
    )
  }
}
