import type { ExampleSentenceWidget } from '../../lib/types'
import type { BoardThemeClasses } from './boardTheme'

/** An English sentence on the board with its key words set off. */
export default function BoardTokens({ tokens, theme }: { tokens: ExampleSentenceWidget['tokens']; theme: BoardThemeClasses }) {
  return (
    <>
      {tokens.map((token, i) => (
        <span key={i}>
          {i > 0 && !/^[.,!?;:]/.test(token.text) ? ' ' : ''}
          <span className={token.highlighted ? `${theme.accent} font-semibold underline decoration-2 underline-offset-[6px]` : undefined}>
            {token.text}
          </span>
        </span>
      ))}
    </>
  )
}
