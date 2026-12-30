// The pictures of the singular and plural lesson: one of a thing, then more of it, while the
// part of the word that shows "more than one" arrives on the board.
import type { ReactNode } from 'react'
import type { CountedLabel, CountedObject, CountedPicturesWidget } from '../../lib/types'
import type { BoardThemeClasses } from './boardTheme'
import { Thing } from './PointingPictures'

const SKIN = '#f3c9a0'
const LINE = '#8a5a34'

/** Head and shoulders; the hair and clothes make the person. */
function Person({ hair, clothes, children }: { hair: ReactNode; clothes: string; children?: ReactNode }) {
  return (
    <>
      {hair}
      <path d="M3 24v-2.500c0-4 3.5-5.5 9-5.500s9 1.5 9 5.500V24Z" fill={clothes} />
      <path d="M10 13h4v3.500l-2 1.5-2-1.500Z" fill={SKIN} />
      <ellipse cx={12} cy={8.5} rx={4.6} ry={5.3} fill={SKIN} />
      <path d="M10.2 8.200v.4M13.8 8.200v.4" stroke="#4a2f1b" strokeWidth={1.1} strokeLinecap="round" />
      <path d="M10.3 11.200q1.7 1.3 3.4 0" fill="none" stroke={LINE} strokeWidth={0.7} strokeLinecap="round" />
      {children}
    </>
  )
}

/** Each thing in a 24 × 24 box. */
function Counted({ object }: { object: CountedObject }) {
  switch (object) {
    case 'book':
      return <Thing object="book" />
    case 'key':
      return (
        <g transform="rotate(-35 12 12)">
          <path d="M10 12h12.500M18 12v4M21.5 12v4.5" fill="none" stroke="#e9b949" strokeWidth={2.6} strokeLinejoin="round" />
          <circle cx={6} cy={12} r={4.2} fill="none" stroke="#e9b949" strokeWidth={2.8} />
        </g>
      )
    case 'ticket':
      return (
        <g transform="rotate(-12 12 12)">
          <path d="M1 6h22v4a2 2 0 0 0 0 4v4H1v-4a2 2 0 0 0 0-4Z" fill="#f0904f" />
          <path d="M16.5 7v10" stroke="#fff" strokeWidth={1.1} strokeDasharray="1.5 1.5" />
          <path d="M4.5 10h8.500M4.5 14h5.5" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" />
        </g>
      )
    case 'email':
      return (
        <>
          <rect x={1.5} y={5} width={21} height={15} rx={1.8} fill="#f7f5f0" />
          <path d="M2.3 6.2 12 13.500l9.7-7.3" fill="none" stroke="#5b9bd5" strokeWidth={1.6} strokeLinejoin="round" />
          <circle cx={21} cy={5.5} r={3} fill="#e5484d" />
        </>
      )
    case 'bill':
      return (
        <>
          <path d="M4 1.500h16v21l-2.7-2-2.6 2-2.7-2-2.7 2-2.6-2-2.7 2Z" fill="#f7f5f0" />
          <path d="M7 6h6M7 9.500h6M7 13h4" stroke="#9aa5a0" strokeWidth={1.3} strokeLinecap="round" />
          <path d="M17.5 6.300a2.6 2.6 0 1 0 0 4.400M13.8 7.800h3M13.8 9.300h3" fill="none" stroke="#e5484d" strokeWidth={1.2} strokeLinecap="round" />
          <path d="M7 17h10" stroke="#e5484d" strokeWidth={1.7} strokeLinecap="round" />
        </>
      )
    case 'watch':
      return (
        <>
          <path d="M8.5 1h7l.8 6H7.700ZM7.7 17h8.600l-.8 6h-7Z" fill="#a8713f" />
          <circle cx={12} cy={12} r={6.8} fill="#e9b949" />
          <circle cx={12} cy={12} r={5.2} fill="#f7f5f0" />
          <path d="M12 8.500V12l2.4 1.5" fill="none" stroke="#24382d" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 12h1.5" stroke="#e9b949" strokeWidth={2} strokeLinecap="round" />
        </>
      )
    case 'city':
      return (
        <>
          <rect x={1} y={12} width={6} height={11} fill="#7fb2e5" />
          <path d="M7.5 7 11 3.5 14.5 7v16h-7Z" fill="#f0904f" />
          <path d="M11 3.500V.8" stroke="#f0904f" strokeWidth={0.9} strokeLinecap="round" />
          <rect x={15} y={9.5} width={8} height={13.5} fill="#5b9bd5" />
          <path
            d="M3 15h2M3 18h2M9.5 9.500h3M9.5 12.500h3M9.5 15.500h3M17 12.500h1.200M20 12.500h1.200M17 15.500h1.200M20 15.500h1.200M17 18.500h1.200M20 18.500h1.2"
            stroke="#fff3c4"
            strokeWidth={1.4}
          />
          <path d="M9.8 23v-4h2.400v4Z" fill="#8a4a20" />
        </>
      )
    case 'man':
      return (
        <Person clothes="#3d5a80" hair={null}>
          <path d="M7.2 8.500C6.5 4.5 8.5 2 12 2s5.5 2.5 4.8 6.500c-.6-2-1.3-2.8-2.3-3.2-1.7.7-4 .7-5.5.2-.8.6-1.4 1.5-1.8 3Z" fill="#8d8d8d" />
          <path d="M9.5 16.7 12 19l2.5-2.300M12 19l-1 5h2Z" fill="#e5484d" stroke="#f7f5f0" strokeWidth={0.8} />
        </Person>
      )
    case 'woman':
      return (
        <Person clothes="#c9507c" hair={<path d="M12 1.500c-5 0-6.8 3.5-6.5 7.5.2 3-.8 4.8-1.3 6.8 3 1.7 12.6 1.7 15.6 0-.5-2-1.5-3.8-1.3-6.8.3-4-1.5-7.5-6.5-7.500Z" fill="#8a4a20" />}>
          <path d="M7.3 8.800C7.3 5 9 3 12 3s4.7 2 4.7 5.800C15 8 13 6.8 12.5 5 11.5 7 9.5 8.3 7.3 8.800Z" fill="#8a4a20" />
          <path d="M9.5 16.800q2.5 2.8 5 0" fill="none" stroke="#fff3c4" strokeWidth={0.9} strokeDasharray=".1 1.2" strokeLinecap="round" />
        </Person>
      )
    case 'child':
      return (
        <g transform="translate(3.6 7.2) scale(.7)">
          <Person clothes="#6cc070" hair={null}>
            <path d="M7 8C6.5 4 8.7 2.2 12 2.200S17.5 4 17 8c-1-1.6-2-2.2-3-2.4-2.2 1-4.7.8-7 2.400Z" fill="#c98a3b" />
            <path d="M6 23.500v-6M18 23.500v-6" stroke="#e5484d" strokeWidth={2.2} />
          </Person>
        </g>
      )
    case 'foot':
      return (
        <g fill={SKIN} stroke={LINE} strokeWidth={0.7}>
          <path d="M7 10.500c0-3 2-4.2 5-4.2 3.5 0 5.5 1.7 5.3 4.7-.1 2-1.3 3.2-1.3 5.5 0 3.3-1 6-3.7 6s-3.3-2.3-3.3-5S7 13.5 7 10.500Z" />
          <ellipse cx={8} cy={4.3} rx={2.1} ry={2.7} />
          <circle cx={11.9} cy={3.4} r={1.6} />
          <circle cx={14.9} cy={4.2} r={1.4} />
          <circle cx={17.2} cy={5.9} r={1.25} />
          <circle cx={18.7} cy={8.2} r={1.1} />
        </g>
      )
    // Things that come in twos are drawn as the pair.
    case 'shoes':
      return (
        <>
          {[[0, 0], [0, 12.4]].map(([x, y]) => (
            <g key={y} transform={`translate(${x} ${y})`}>
              <path d="M2 1.5c2 1 4.5 1 6.5 0l4 3.300c2 1.5 9.5 1.2 10 4.700H2Z" fill="#a8602f" />
              <path d="M1.8 9.500h21v1.200H9.500L8.5 9.8 7.8 11.500h-6Z" fill="#3a2416" />
              <path d="M9.2 4.800l1.8-1.300M11.2 6.200l1.5-1.5" stroke="#fff3c4" strokeWidth={0.9} strokeLinecap="round" />
            </g>
          ))}
        </>
      )
    case 'boots':
      return (
        <>
          {[0, 11.5].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="M1.5 3h5.800v11.500c1.5 1.3 4.7 1.7 4.7 5.500H1.500Z" fill="#6b3f2a" />
              <rect x={0.8} y={1.5} width={7.2} height={3} rx={1.5} fill="#f7f5f0" />
              <path d="M1.5 20H12v2H1.500Z" fill="#2b1a10" />
            </g>
          ))}
        </>
      )
    case 'jeans':
      return (
        <>
          <path d="M5 1.500h14l2 21h-6.500L12 9.5 9.5 22.500H3Z" fill="#4f7fc0" />
          <path d="M4.8 1.500h14.400l.3 2.800h-15Z" fill="#3a63a0" />
          <path d="M12 4.300v4M6.3 5.500q.3 2.3 2.9 2.300M17.7 5.500q-.3 2.3-2.9 2.300M3.2 20.700h6.500M14.3 20.700h6.5" fill="none" stroke="#f0c070" strokeWidth={0.7} strokeLinecap="round" />
          <circle cx={12} cy={2.9} r={0.7} fill="#f0c070" />
        </>
      )
    case 'gloves':
      return (
        <>
          {['translate(0 0)', 'translate(24 0) scale(-1 1)'].map((place) => (
            <g key={place} transform={place}>
              <g stroke="#d8434e" strokeLinecap="round">
                <path d="M3.5 11V6.500M5.7 10V4.500M7.9 11V5.5" strokeWidth={2} />
                <path d="M9 14.500l1.7-2.6" strokeWidth={2.1} />
              </g>
              <path d="M2.5 10h6.400v5.500l-1 2.500H3.500l-1-2.500Z" fill="#d8434e" />
              <rect x={2.7} y={17.5} width={6} height={4} rx={1} fill="#f7f5f0" />
            </g>
          ))}
        </>
      )
    case 'glasses':
      return (
        <>
          <path d="M1.3 11.5 2.6 8.300M22.7 11.5 21.4 8.3" fill="none" stroke="#c98a3b" strokeWidth={0.9} strokeLinecap="round" />
          <path d="M10.2 12q1.8-1.3 3.6 0" fill="none" stroke="#c98a3b" strokeWidth={0.9} />
          {[5.8, 18.2].map((cx, i) => (
            <g key={cx}>
              <rect x={cx - 4.5} y={9.5} width={9} height={7} rx={3} fill="#bfe3ff" fillOpacity={0.3} stroke="#c98a3b" strokeWidth={0.9} />
              <rect x={cx - 3.7} y={10.3} width={7.4} height={5.4} rx={2.3} fill="#fff3a8" className="board-arrive" style={{ animationDelay: `${900 + i * 700}ms` }} />
            </g>
          ))}
        </>
      )
  }
}

/** `count` things in a row, centred on cx; `from` on they arrive one after the other. */
function Row({ object, count, cx, cy, size, gap, from = count }: { object: CountedObject; count: number; cx: number; cy: number; size: number; gap: number; from?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${cx + (i - (count - 1) / 2) * gap - size / 2} ${cy - size / 2}) scale(${size / 24})`}>
          <g className={i >= from ? 'board-arrive' : undefined} style={i >= from ? { animationDelay: `${(i - from) * 350}ms` } : undefined}>
            <Counted object={object} />
          </g>
        </g>
      ))}
    </>
  )
}

function Label({ label, theme }: { label: CountedLabel; theme: BoardThemeClasses }) {
  return (
    <span lang="en">
      {label.map((part, i) =>
        part.highlighted ? (
          <span key={i} className={`board-arrive inline-block font-semibold underline decoration-2 underline-offset-[6px] ${theme.accent}`} style={{ animationDelay: '900ms' }}>
            {part.text}
          </span>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </span>
  )
}

export default function CountedPictures({ widget, theme }: { widget: CountedPicturesWidget; theme: BoardThemeClasses }) {
  const { cells, tag } = widget
  const alone = cells.length === 1
  const pairs = cells.some((cell) => cell.single)
  // One key stays where it is while the others arrive, so the first step's picture lives on.
  const columns = alone ? 'max-w-xl grid-cols-1' : pairs ? 'max-w-3xl grid-cols-1 sm:grid-cols-2' : 'max-w-3xl grid-cols-2'

  return (
    <div className={`flex w-full flex-col items-center gap-3 ${theme.chalk}`}>
      {tag && <span className={`rounded-full border ${theme.ruleBorder} ${theme.ruleBg} ${theme.accent} px-3 py-0.5 text-sm font-semibold`}>{tag}</span>}
      <div className={`grid w-full gap-x-4 gap-y-4 sm:gap-x-10 sm:gap-y-8 ${columns}`}>
        {cells.map(({ object, count, label, single }) =>
          single ? (
            <div key={object} className="mx-auto w-full max-w-[17rem] sm:max-w-none">
              <svg viewBox="0 0 240 74" width="100%" aria-hidden="true" className="block">
                <Row object={object} count={1} cx={48} cy={38} size={56} gap={0} />
                <path d="M92 40h22M107 33l8 7-8 7" fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
                <Row object={object} count={count} cx={180} cy={38} size={56} gap={60} from={0} />
              </svg>
              <div className="grid grid-cols-[2fr_3fr] whitespace-nowrap text-center text-base sm:text-xl leading-relaxed">
                <Label label={single} theme={theme} />
                <Label label={label} theme={theme} />
              </div>
            </div>
          ) : (
            <div key={object}>
              <svg viewBox="0 0 240 92" width="100%" aria-hidden="true" className="block">
                {object === 'glasses' ? (
                  <Row object={object} count={1} cx={120} cy={40} size={150} gap={0} />
                ) : alone ? (
                  <Row key={count} object={object} count={count} cx={count === 1 ? 50 : 120} cy={46} size={72} gap={70} from={1} />
                ) : (
                  <Row object={object} count={count} cx={120} cy={46} size={count > 4 ? 50 : count === 1 ? 84 : 56} gap={count > 4 ? 44 : count > 3 ? 54 : 66} />
                )}
              </svg>
              <p className={`mt-1 text-center leading-relaxed ${tag && alone ? 'text-lg sm:text-3xl' : alone ? 'text-2xl sm:text-4xl' : 'text-base sm:text-2xl'}`}>
                <Label key={count} label={label} theme={theme} />
              </p>
            </div>
          ),
        )}
      </div>
    </div>
  )
}
