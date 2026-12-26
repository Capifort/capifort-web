'use client'

import { useEffect, useState } from 'react'
import { SherlockFigure } from '@/components/landing/figures'

const PURCHASING = 0
const WAREHOUSE = 1
const ACCOUNTS_PAYABLE = 2
const APPROVALS = 3
const OFFICE = 4

// In the order Sherlock visits them
const STOPS = [
  { name: 'Purchasing', line: 'Sherlock opens order PO-8392, created on Jul 12.' },
  { name: 'Warehouse', line: 'The goods arrived, and the receipt matches the order.' },
  { name: 'Accounts payable', line: 'The invoice agrees with the order: $72,850.' },
  { name: 'Approvals', line: 'The approval is dated Jul 14, two days after the order.' },
  { name: "Auditor's office", line: 'The finding is ready with its evidence. The decision is yours.' },
]

// Points without a stop are the stairwell
const ROUTE: { x: number; y: number; stop?: number }[] = [
  { x: 262, y: 286, stop: PURCHASING },
  { x: 380, y: 286 },
  { x: 380, y: 546 },
  { x: 262, y: 546, stop: WAREHOUSE },
  { x: 380, y: 546 },
  { x: 380, y: 416 },
  { x: 262, y: 416, stop: ACCOUNTS_PAYABLE },
  { x: 380, y: 416 },
  { x: 380, y: 286 },
  { x: 482, y: 286, stop: APPROVALS },
  { x: 380, y: 286 },
  { x: 380, y: 156 },
  { x: 310, y: 156, stop: OFFICE },
]
const LAST_STEP = ROUTE.length - 1
const stepOfStop = (stop: number) => ROUTE.findIndex((point) => point.stop === stop)

const DARK_WALL = '#1a3550'
const DARK_LABEL = '#a9bdd4'
const FADE = 'transition-opacity duration-[600ms] delay-[400ms] ease-[ease] motion-reduce:transition-none'
const GLOW = 'transition-[fill] duration-700 delay-200 ease-[ease] motion-reduce:transition-none'
const DAWN = 'transition-[opacity,stroke,transform] duration-[2400ms] ease-[ease] motion-reduce:transition-none'
const WALK = 'transition-transform ease-linear motion-reduce:transition-none'

function walkDistance(step: number) {
  if (step === 0) return 0
  return Math.abs(ROUTE[step - 1].x - ROUTE[step].x) + Math.abs(ROUTE[step - 1].y - ROUTE[step].y)
}

function walkSeconds(step: number) {
  return walkDistance(step) / 300
}

function Wall({ x, y, width = 258, color }: { x: number; y: number; width?: number; color: string }) {
  return <rect x={x} y={y} width={width} height="118" className={GLOW} style={{ fill: color }} />
}

function RoomLabel({
  x,
  y,
  anchor,
  color,
  children,
}: {
  x: number
  y: number
  anchor: 'start' | 'end'
  color: string
  children: React.ReactNode
}) {
  return (
    <text x={x} y={y} fontSize="14" textAnchor={anchor} className={GLOW} style={{ fill: color }}>
      {children}
    </text>
  )
}

function EvidenceCard({
  x,
  y,
  width = 122,
  visible,
  title,
  detail,
  isException = false,
}: {
  x: number
  y: number
  width?: number
  visible: boolean
  title: string
  detail: string
  isException?: boolean
}) {
  return (
    <g className={`${FADE} ${visible ? 'opacity-100' : 'opacity-0'}`}>
      <rect x={x} y={y} width={width} height="50" rx="4" fill="#ffffff" />
      <text x={x + 11} y={y + 21} fontSize="15" fontWeight="700" fill="#081626">
        {title}
      </text>
      <text x={x + 11} y={y + 40} fontSize="14.5" fontWeight="500" fill={isException ? '#a34700' : '#42526b'}>
        {detail}
      </text>
    </g>
  )
}

// The daylight layer covers the nearest positioned ancestor, so the page must be `relative`.
export function NightAuditScene() {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setPlaying(false)
    setStep(LAST_STEP)
  }, [])

  // Walks to the next point once Sherlock has arrived and spent a moment in the room
  useEffect(() => {
    if (!playing) return
    if (step === LAST_STEP) {
      setPlaying(false)
      return
    }
    const roomPause = ROUTE[step].stop === undefined ? 0 : 2.1
    const timer = setTimeout(() => setStep(step + 1), (walkSeconds(step) + roomPause) * 1000)
    return () => clearTimeout(timer)
  }, [playing, step])

  const isSearched = (stop: number) => step >= stepOfStop(stop)
  const currentStop = STOPS.findLastIndex((_, stop) => isSearched(stop))
  const isDay = isSearched(OFFICE)
  const playLabel = playing ? 'Pause' : step === LAST_STEP ? 'Replay' : 'Play'

  function wallColor(stop: number) {
    if (!isSearched(stop)) return DARK_WALL
    return stop === APPROVALS ? '#ffb45c' : '#ffdfab'
  }

  function labelColor(stop: number) {
    return isSearched(stop) ? '#3b2a10' : DARK_LABEL
  }

  function handlePlayPause() {
    if (!playing && step === LAST_STEP) setStep(0)
    setPlaying(!playing)
  }

  function showStop(stop: number) {
    setPlaying(false)
    setStep(stepOfStop(stop))
  }

  const walkStyle = {
    transform: `translate(${ROUTE[step].x}px, ${ROUTE[step].y}px)`,
    transitionDuration: `${walkSeconds(step) || 0.6}s`,
  }

  return (
    <>
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-[linear-gradient(#17375a_0%,#2f557c_28%,#c98f78_62%,#ffc98a_82%)] ${DAWN} ${
          isDay ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <section
        className="flex-[1_1_528px] min-w-0 text-white px-[clamp(20px,3vw,52px)] pt-[clamp(28px,3vw,44px)] pb-7 flex flex-col justify-between gap-6"
        aria-label="How Sherlock runs an audit"
      >
        <h2 className="relative z-10 m-0 text-[length:clamp(28px,2.8vw,42px)] leading-[1.12] font-semibold tracking-[-0.026em]">
          Sherlock follows the transaction.
          <br />
          You make the call.
        </h2>
        <svg
          viewBox="64 0 662 566"
          role="img"
          aria-label="A cutaway office building at night. Sherlock, a small caped agent, follows one purchase through purchasing, the warehouse, accounts payable and approvals, lighting each room. At dawn it brings the finding to the auditor's desk."
          className="relative block h-auto max-h-[max(400px,calc(100vh-300px))] w-full overflow-visible"
        >
          <defs>
            <radialGradient id="lantern">
              <stop offset="0" stopColor="#e4f2ff" stopOpacity="0.75" />
              <stop offset="1" stopColor="#8fc4f5" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path
            d="M314 19h.1M618 -106h.1M245 190h.1M-61 -127h.1M130 -44h.1M887 -63h.1M670 158h.1M-88 65h.1M848 62h.1M649 83h.1M243 289h.1M674 -125h.1M843 -51h.1M-110 188h.1M396 96h.1M684 72h.1M626 201h.1M82 169h.1M379 -121h.1M-21 27h.1M622 -115h.1M-32 3h.1M330 183h.1M26 84h.1M275 127h.1M141 140h.1M-19 106h.1M-74 80h.1M247 -95h.1M784 203h.1M761 -24h.1M580 267h.1M722 -101h.1M174 221h.1M49 102h.1M492 189h.1M581 159h.1M863 87h.1M254 -12h.1M157 12h.1M432 91h.1M-4 243h.1M889 297h.1M300 6h.1M349 294h.1M-126 -19h.1M552 -58h.1M396 -153h.1M717 -40h.1M621 -18h.1M703 -81h.1M661 -111h.1M190 169h.1M-98 -67h.1M179 -17h.1M88 -164h.1M629 5h.1M198 121h.1M742 293h.1M324 -99h.1M689 118h.1M763 38h.1M705 -129h.1M-7 -23h.1M44 -153h.1M24 169h.1M68 221h.1M587 -92h.1M884 79h.1M154 139h.1M-22 -73h.1M-116 297h.1M137 4h.1M641 167h.1M97 210h.1M463 9h.1M516 17h.1M-144 160h.1M871 -63h.1M-26 278h.1"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            className={`${DAWN} ${isDay ? 'opacity-0' : 'opacity-70'}`}
          />
          <circle
            cx="640"
            cy="64"
            r="72"
            fill="none"
            strokeWidth="20"
            className={DAWN}
            style={{ stroke: isDay ? '#ffe2b3' : '#37597f', transform: `translate(0px, ${isDay ? 0 : 34}px)` }}
          />
          <path
            d="M-1100 552V474h85V552zM-997 552V461h53V552zM-944 552V451h70V552zM-856 552V297h78V552zM-770 552V425h75V552zM-695 552V481h92V552zM-603 552V348h66V552zM-529 552V462h104V552zM-407 552V388h93V552zM-306 552V266h87V552zM-211 552V408h59V552zM-144 552V309h98V552zM-46 552V441h63V552zM25 552V277h63V552zM96 552V419h61V552zM165 552V283h77V552zM242 552V337h95V552zM345 552V458h51V552zM396 552V391h84V552zM480 552V447h100V552zM588 552V391h93V552zM689 552V442h73V552zM762 552V426h80V552zM842 552V468h49V552zM899 552V420h102V552zM1001 552V399h60V552zM1079 552V305h49V552zM1146 552V307h83V552zM1247 552V389h101V552zM1348 552V268h99V552zM1447 552V348h82V552zM1529 552V382h64V552zM1611 552V475h90V552zM1701 552V267h95V552zM1804 552V455h68V552zM1872 552V389h76V552z"
            fill="#10273f"
          />
          <path
            d="M-1032 491v7M-1077 517v7M-1067 501v7M-979 490v7M-978 497v7M-960 498v7M-926 491v7M-904 487v7M-924 482v7M-839 345v7M-814 384v7M-819 319v7M-755 503v7M-755 471v7M-751 515v7M-681 505v7M-628 523v7M-619 516v7M-567 395v7M-579 527v7M-573 372v7M-476 503v7M-489 488v7M-480 523v7M-354 462v7M-357 448v7M-350 428v7M-288 478v7M-263 434v7M-270 283v7M-174 450v7M-175 441v7M-166 440v7M-86 356v7M-78 478v7M-70 393v7M-30 465v7M-17 475v7M-27 493v7M69 460v7M54 301v7M63 466v7M140 470v7M123 499v7M141 503v7M183 325v7M184 429v7M182 361v7M308 517v7M271 523v7M278 353v7M371 499v7M378 510v7M375 523v7M463 445v7M412 488v7M458 524v7M538 519v7M521 524v7M532 500v7M641 520v7M666 413v7M614 411v7M711 496v7M725 509v7M728 520v7M779 491v7M785 485v7M821 503v7M871 517v7M859 493v7M874 508v7M975 467v7M925 456v7M921 511v7M1026 476v7M1024 507v7M1021 431v7M1105 379v7M1112 371v7M1100 422v7M1215 340v7M1181 351v7M1194 347v7M1326 505v7M1298 494v7M1319 422v7M1395 401v7M1424 392v7M1425 454v7M1484 494v7M1511 403v7M1500 407v7M1543 520v7M1564 399v7M1559 440v7M1641 528v7M1633 517v7M1680 491v7M1767 384v7M1726 433v7M1777 518v7M1836 487v7M1822 498v7M1826 487v7M1920 484v7M1907 432v7M1911 481v7"
            stroke="#d9b77c"
            strokeWidth="5"
            opacity="0.55"
          />
          <rect x="-2500" y="550" width="6000" height="2400" fill="#050e1a" />

          <path d="M80 30h600v520h-600z" fill="#29486a" />
          <path d="M70 22h620v10h-620zM150 2h60v20h-60zM240 10h34v12h-34z" fill="#29486a" />
          <Wall x={88} y={38} width={584} color={wallColor(OFFICE)} />
          <Wall x={88} y={168} color={wallColor(PURCHASING)} />
          <Wall x={414} y={168} color={wallColor(APPROVALS)} />
          <Wall x={88} y={298} color={wallColor(ACCOUNTS_PAYABLE)} />
          <Wall x={414} y={298} color={DARK_WALL} />
          <Wall x={88} y={428} color={wallColor(WAREHOUSE)} />
          <Wall x={414} y={428} color={DARK_WALL} />
          <path d="M350 156h60v390h-60z" fill="#122a43" />
          <path d="M346 206h68v80h-68zM346 336h68v80h-68zM346 466h68v80h-68z" fill="#122a43" />
          <circle cx="0" cy="-36" r="100" fill="url(#lantern)" className={WALK} style={walkStyle} />
          <path d="M356 180v366M404 180v366" stroke="#29486a" strokeWidth="2" />
          <g fill="#0a1a2c">
            <path d="M106 248h112v6h-6v32h-6v-32h-88v32h-6v-32h-6z" />
            <path d="M176 222h34v22h-14v4h-6v-4h-14z" />
            <path d="M102 488h6v58h-6zM214 488h6v58h-6zM102 508h118v5h-118zM102 540h118v5h-118zM114 490h26v18h-26zM144 494h20v14h-20zM172 486h34v22h-34zM112 520h40v20h-40zM160 524h24v16h-24zM188 518h22v22h-22z" />
            <path d="M104 360h36v56h-36zM144 372h36v44h-36zM184 360h36v56h-36z" />
            <path
              d="M114 376h16M114 394h16M154 388h16M154 403h16M194 376h16M194 394h16"
              stroke="#5b7391"
              strokeWidth="3"
            />
            <path d="M546 248h112v6h-6v32h-6v-32h-88v32h-6v-32h-6z" />
            <path d="M590 246v-6h8v-10a8 8 0 1 1 10 0v10h8v6z" />
            <path d="M446 378h112v6h-6v32h-6v-32h-88v32h-6v-32h-6z" />
            <path d="M558 378h112v6h-6v32h-6v-32h-88v32h-6v-32h-6z" />
            <path d="M466 354h34v20h-14v4h-6v-4h-14zM600 354h34v20h-14v4h-6v-4h-14z" />
            <path d="M430 446h228v6h-228zM430 478h228v6h-228zM430 510h228v6h-228zM430 446h6v100h-6zM652 446h6v100h-6z" />
            <path d="M444 458h8v20h-8zM455 456h10v22h-10zM468 460h7v18h-7zM500 456h9v22h-9zM512 459h9v19h-9zM580 456h12v22h-12zM596 460h8v18h-8zM446 490h10v20h-10zM460 488h9v22h-9zM540 490h12v20h-12zM556 488h8v22h-8zM568 491h9v19h-9zM620 488h12v22h-12zM480 524h36v22h-36zM560 520h44v26h-44z" />
          </g>

          <RoomLabel x={336} y={190} anchor="end" color={labelColor(PURCHASING)}>
            Purchasing
          </RoomLabel>
          <RoomLabel x={426} y={190} anchor="start" color={labelColor(APPROVALS)}>
            Approvals
          </RoomLabel>
          <RoomLabel x={336} y={320} anchor="end" color={labelColor(ACCOUNTS_PAYABLE)}>
            Accounts payable
          </RoomLabel>
          <RoomLabel x={426} y={320} anchor="start" color={DARK_LABEL}>
            Payroll
          </RoomLabel>
          <RoomLabel x={336} y={450} anchor="end" color={labelColor(WAREHOUSE)}>
            Warehouse
          </RoomLabel>
          <RoomLabel x={426} y={442} anchor="start" color={DARK_LABEL}>
            Records
          </RoomLabel>
          <RoomLabel x={660} y={60} anchor="end" color={labelColor(OFFICE)}>
            Auditor&apos;s office
          </RoomLabel>

          <EvidenceCard x={100} y={171} visible={isSearched(PURCHASING)} title="PO-8392" detail="Created Jul 12" />
          <EvidenceCard x={100} y={431} visible={isSearched(WAREHOUSE)} title="Goods receipt" detail="Matches order" />
          <EvidenceCard
            x={100}
            y={303}
            width={92}
            visible={isSearched(ACCOUNTS_PAYABLE)}
            title="Invoice"
            detail="$72,850"
          />
          <EvidenceCard
            x={540}
            y={171}
            visible={isSearched(APPROVALS)}
            title="Approval"
            detail="Jul 14, late"
            isException
          />

          <g fill="#0a1a2c">
            <path d="M430 114h170v7h-8v35h-7v-35h-140v35h-7v-35h-8z" />
            <path d="M556 114v-26l-12-9 4-5 16 12v28z" />
          </g>
          <g className={`${FADE} ${isDay ? 'opacity-100' : 'opacity-0'}`}>
            <circle cx="498" cy="72" r="13" fill="#5a3420" />
            <path d="M472 114c0-20 10-28 26-28s26 8 26 28z" fill="#1d56b8" />
            <rect x="446" y="106" width="34" height="8" fill="#ffffff" />
          </g>
          <EvidenceCard
            x={100}
            y={50}
            width={150}
            visible={isDay}
            title="Finding ready"
            detail="4 sources attached"
            isException
          />

          <g stroke="#5fb0ff" strokeWidth="4" strokeLinecap="round">
            {ROUTE.slice(1).map((point, index) => {
              const from = ROUTE[index]
              const walked = step > index
              return (
                <line
                  key={index}
                  x1={from.x}
                  y1={from.y - 5}
                  x2={point.x}
                  y2={point.y - 5}
                  strokeDasharray={`${walkDistance(index + 1)} 400`}
                  className="transition-[stroke-dashoffset] ease-linear motion-reduce:transition-none"
                  style={{
                    strokeDashoffset: walked ? 0 : walkDistance(index + 1),
                    opacity: walked ? 1 : 0,
                    transitionDuration: `${walked ? walkSeconds(index + 1) : 0}s`,
                  }}
                />
              )
            })}
          </g>
          <g className={WALK} style={walkStyle}>
            <SherlockFigure />
          </g>
        </svg>
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <div className="flex-[1_1_320px] min-h-[58px]">
            <p className="m-0 text-[20px] leading-[1.35] font-semibold">{STOPS[currentStop].name}</p>
            <p className="mt-0.5 text-[16px] text-[#c5d2e1]">{STOPS[currentStop].line}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {STOPS.map((stop, index) => (
              <button
                key={stop.name}
                type="button"
                onClick={() => showStop(index)}
                aria-label={stop.name}
                aria-pressed={index === currentStop}
                className="flex h-11 w-11 items-center"
              >
                <span
                  className={`block h-[5px] w-full rounded-[3px] ${
                    index === currentStop ? 'bg-[#c3e0fb]' : index < currentStop ? 'bg-[#7f9cbd]' : 'bg-[#3a506b]'
                  }`}
                />
              </button>
            ))}
            <button
              className="h-11 min-w-[76px] ml-2 text-[15px] font-semibold text-white bg-transparent border border-[#5d718c] rounded-[6px]"
              type="button"
              onClick={handlePlayPause}
            >
              {playLabel}
            </button>
          </div>
        </div>
      </section>
    </>
  )
}
