// The pictures of the this / that / these / those lesson: an open hand with big things next to it
// (near), a pointing hand with small things in the distance (far), and the same hand on a
// timeline. Drawn as SVG so they stay sharp and sit on the board in both of its colours.
import { useEffect, useState } from 'react'
import type { PointingCell, PointingGridWidget, PointingObject, PointingTimelineWidget } from '../../lib/types'
import BoardTokens from './BoardTokens'
import type { BoardThemeClasses } from './boardTheme'

const SKIN = '#f3c9a0'
const SKIN_LINE = '#8a5a34'
const SLEEVE = '#5b9bd5'

/** Things to point at, each drawn in a 24 × 24 box. */
export function Thing({ object }: { object: PointingObject }) {
  switch (object) {
    case 'apple':
      return (
        <>
          <path
            d="M18.237 21A15 15 0 0 0 22 11a6 6 0 0 0-10-4.472A6 6 0 0 0 2 11a15.1 15.1 0 0 0 3.763 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 21"
            fill="#e5484d"
          />
          <path d="M5.2 11.5a3.2 3.2 0 0 1 2.6-3" fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M12 7V3" stroke="#a8713f" strokeWidth={1.5} strokeLinecap="round" />
          <path d="M12.6 4.2C13.4 1.6 16 .8 18.4 1.4 17.8 4 15 5.2 12.6 4.200Z" fill="#6cc070" />
        </>
      )
    case 'book':
      return (
        <>
          <rect x={3.5} y={1.5} width={17} height={21} rx={1.5} fill="#4f8fe0" />
          <path d="M6 18.500h14.500v2.800H6a1.4 1.4 0 0 1 0-2.800Z" fill="#fff" />
          <path d="M7 1.500v17" stroke="#2f64a8" strokeWidth={1.2} />
          <path d="M10.5 6.500h6.500M10.5 9.500h4.5" stroke="#fff" strokeWidth={1.3} strokeLinecap="round" />
        </>
      )
    case 'star':
      return <path d="M12 1.500l3.2 6.7 7.3 1-5.3 5.1 1.3 7.300L12 18.100l-6.5 3.5 1.3-7.300L1.5 9.200l7.3-1Z" fill="#ffd34d" />
    case 'cookie':
      return (
        <>
          <circle cx={12} cy={12} r={10.5} fill="#d9a05b" />
          {[[8, 7.5], [15, 7], [12, 12.5], [6.5, 13.5], [17.5, 13], [11, 18]].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.5} fill="#5d3a1e" />
          ))}
        </>
      )
    case 'balloon':
      return (
        <>
          <path d="M12 16.500q-2 3.5 0 7" fill="none" stroke="currentColor" strokeWidth={0.9} />
          <ellipse cx={12} cy={8.5} rx={7} ry={8.2} fill="#ef6aa8" />
          <path d="M10.5 17.8 12 16l1.5 1.800Z" fill="#ef6aa8" />
          <path d="M8 7a4 4 0 0 1 2.5-3" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={1.2} strokeLinecap="round" />
        </>
      )
  }
}

function PlacedThing({ object, cx, cy, size }: { object: PointingObject; cx: number; cy: number; size: number }) {
  return (
    <g transform={`translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 24})`}>
      <Thing object={object} />
    </g>
  )
}

/** A finger: a thick round line with an outline. */
function Finger({ d, width }: { d: string; width: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={SKIN_LINE} strokeWidth={width + 3} />
      <path d={d} stroke={SKIN} strokeWidth={width} />
    </g>
  )
}

/** Open hand held out to the right, thumb up, its longest fingertip at (0, 0); as big as the pointing hand. */
function OpenHand() {
  return (
    <g>
      <rect x={-104} y={-13} width={32} height={36} rx={5} fill={SLEEVE} />
      <rect x={-78} y={-15} width={10} height={40} rx={4} fill="#fff" />
      <Finger d="M-56 -6 L-31 -37" width={11} />
      <rect x={-68} y={-15} width={40} height={41} rx={13} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      <Finger d="M-34 -10 H-9" width={9} />
      <Finger d="M-34 0 H-6" width={9} />
      <Finger d="M-34 10 H-9" width={9} />
      <Finger d="M-34 20 H-15" width={8} />
      <path d="M-56 -6 L-46 -18.4 M-50 -8 H-38 M-46 0 H-38 M-46 10 H-38 M-50 18 H-38" fill="none" stroke={SKIN} strokeWidth={11} strokeLinecap="round" />
    </g>
  )
}

/** Hand pointing right, its fingertip at (0, 0). */
function PointingHand() {
  return (
    <g>
      <rect x={-104} y={-4} width={32} height={36} rx={5} fill={SLEEVE} />
      <rect x={-78} y={-6} width={10} height={40} rx={4} fill="#fff" />
      <rect x={-68} y={-6} width={36} height={39} rx={12} fill={SKIN} stroke={SKIN_LINE} strokeWidth={1.5} />
      <Finger d="M-46 0 H-6" width={11} />
      <Finger d="M-42 12 H-31" width={9} />
      <Finger d="M-42 21 H-33" width={8} />
      <Finger d="M-43 29 H-36" width={7} />
      <path d="M-58 2 h14" stroke={SKIN} strokeWidth={11} strokeLinecap="round" />
      <Finger d="M-56 0 Q-50 -12 -38 -13" width={9} />
    </g>
  )
}

function PointingScene({ cell }: { cell: PointingCell }) {
  const { object, far, many } = cell
  return (
    <svg viewBox="0 0 240 124" width="100%" aria-hidden="true" className="block">
      {far ? (
        <>
          <g transform="translate(112 58) rotate(-20)">
            <PointingHand />
          </g>
          <path d="M122 54 L172 35" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" />
          {(many ? [[188, 28], [207, 18], [226, 28]] : [[196, 26]]).map(([cx, cy]) => (
            <PlacedThing key={cx} object={object} cx={cx} cy={cy} size={17} />
          ))}
        </>
      ) : (
        <>
          <g transform="translate(112 68)">
            <OpenHand />
          </g>
          {(many ? [[151, 84], [208, 84], [179.5, 36]] : [[174, 62]]).map(([cx, cy]) => (
            <PlacedThing key={cx} object={object} cx={cx} cy={cy} size={many ? 54 : 96} />
          ))}
        </>
      )}
    </svg>
  )
}

export function PointingGrid({ widget, theme }: { widget: PointingGridWidget; theme: BoardThemeClasses }) {
  const { cells, active } = widget
  return (
    <div className="grid w-full max-w-3xl grid-cols-2 gap-2 sm:gap-4">
      {cells.map((cell, i) => {
        const hidden = active !== undefined && i > active
        return (
          <div
            key={i}
            className={`rounded-xl border px-2 py-2 sm:px-4 sm:py-3 transition-colors duration-500 ${
              i === active ? `${theme.ruleBorder} ${theme.ruleBg}` : 'border-transparent'
            }`}
          >
            <div className={`transition-opacity duration-700 motion-reduce:transition-none ${hidden ? 'invisible opacity-0' : 'opacity-100'} ${theme.chalk}`}>
              <PointingScene cell={cell} />
              <p lang="en" className="mt-1 text-center text-sm sm:text-2xl leading-relaxed">
                <BoardTokens tokens={cell.tokens} theme={theme} />
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

const NOW_X = 322
const PAST_X = 104
const AXIS_Y = 74

/** A curly bracket above the axis, `half` to each side of x. */
function Bracket({ x, half }: { x: number; half: number }) {
  const y = AXIS_Y - 9
  return (
    <path
      d={`M${x - half} ${y} q0 -9 9 -9 H${x - 8} q8 0 8 -9 q0 9 8 9 H${x + half - 9} q9 0 9 9`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
    />
  )
}

export function PointingTimeline({ widget, theme }: { widget: PointingTimelineWidget; theme: BoardThemeClasses }) {
  // The hand always starts at this year, so that it is seen going back in time.
  const [at, setAt] = useState<PointingTimelineWidget['at']>('now')
  useEffect(() => {
    const timer = setTimeout(() => setAt(widget.at), 400)
    return () => clearTimeout(timer)
  }, [widget.at])
  const past = at === 'past'

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-3">
      <span className={`rounded-full border ${theme.ruleBorder} ${theme.ruleBg} ${theme.accent} px-3 py-0.5 text-sm font-semibold`}>{widget.tag}</span>
      <svg viewBox="0 0 420 194" width="100%" aria-hidden="true" className={`block ${theme.chalk}`}>
        <path d={`M12 ${AXIS_Y} H400`} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
        <path d={`M396 ${AXIS_Y - 8} L410 ${AXIS_Y} L396 ${AXIS_Y + 8}`} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />

        <g className={past ? undefined : theme.accent}>
          <path d={`M${NOW_X} ${AXIS_Y - 8} V${AXIS_Y + 8}`} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
          <Bracket x={NOW_X} half={28} />
          <text x={NOW_X} y={36} textAnchor="middle" fontSize={20} fontWeight={600} fill="currentColor" lang="en">
            this year
          </text>
        </g>

        <g
          className={`${theme.accent} transition-opacity duration-700 motion-reduce:transition-none ${past ? 'opacity-100 delay-1000 motion-reduce:delay-0' : 'opacity-0'}`}
        >
          {[-42, -21, 0, 21, 42].map((dx) => (
            <path key={dx} d={`M${PAST_X + dx} ${AXIS_Y - 6} v12`} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
          ))}
          <Bracket x={PAST_X} half={56} />
          <text x={PAST_X} y={36} textAnchor="middle" fontSize={20} fontWeight={600} fill="currentColor" lang="en">
            20 years ago
          </text>
        </g>

        <g
          className="transition-transform duration-[1600ms] ease-in-out motion-reduce:transition-none"
          style={{ transform: `translate(${past ? PAST_X : NOW_X}px, ${AXIS_Y + 18}px)` }}
        >
          <g transform="rotate(-90) scale(0.95)">
            <PointingHand />
          </g>
        </g>
      </svg>
      <p lang="en" className={`text-center text-xl sm:text-3xl leading-relaxed ${theme.chalk}`}>
        <BoardTokens tokens={widget.tokens} theme={theme} />
      </p>
    </div>
  )
}
