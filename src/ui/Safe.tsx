import { Component, type ReactNode } from 'react'
import { useT } from '../lib/i18n.tsx'

function Broken({ error }: { error: Error }) {
  const t = useT()
  return (
    <>
      <header><h1>{t('This page could not be shown')}</h1></header>
      <p>{t('Your saved progress was not changed. The other pages still work. In Settings you can export your progress or go back to an earlier copy.')}</p>
      <div className="pair"><a className="primary" href="#/">{t('Back to Today')}</a><a className="secondary" href="#/settings">{t('Settings')}</a></div>
      <pre className="raw" dir="ltr">{error.message}</pre>
    </>
  )
}

/** One page that fails does not take the menus and the other pages with it. */
export class Safe extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError = (error: Error) => ({ error })
  render() { return this.state.error ? <Broken error={this.state.error} /> : this.props.children }
}
