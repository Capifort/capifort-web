import { SherlockFigure } from '@/components/landing/figures'

export interface AuditProcess {
  id: string
  name: string
  // In the order Sherlock checks them: top left, top right, bottom left, bottom right
  rooms: string[]
  exceptionRoom: number
  exceptionLabel: string
  title: string
  description: string
  roof: React.ReactNode
  furniture: React.ReactNode
}

export const AUDIT_PROCESSES: AuditProcess[] = [
  {
    id: 'procure-to-pay',
    name: 'Procure to pay',
    rooms: ['Order', 'Approval', 'Goods receipt', 'Payment'],
    exceptionRoom: 1,
    exceptionLabel: '2 days late',
    title: 'Catch the late approval',
    description:
      'Look for late approvals, duplicate invoices, three-way match exceptions and purchases split below a threshold.',
    roof: (
      <>
        <path d="M20 164v-22l44 -20v20l44 -20v20l44 -20v42z" />
        <path d="M318 164v-54h34v54z" />
      </>
    ),
    furniture: (
      <>
        <path d="M36 244h86v6h-6v28h-6v-28h-62v28h-6v-28h-6z" />
        <path d="M80 220h32v18h-13v6h-6v-6h-13z" />
        <path d="M280 244h86v6h-6v28h-6v-28h-62v28h-6v-28h-6z" />
        <path d="M36 364h34v30h-34zM74 370h28v24h-28zM46 340h30v22h-30z" />
        <path d="M280 338h34v56h-34zM320 350h34v44h-34z" />
      </>
    ),
  },
  {
    id: 'order-to-cash',
    name: 'Order to cash',
    rooms: ['Sales order', 'Credit check', 'Delivery', 'Invoice'],
    exceptionRoom: 2,
    exceptionLabel: 'None found',
    title: 'Spot the missing delivery',
    description:
      'Look for credit limit breaches, invoices without delivery, unusual discounts and revenue cutoff errors.',
    roof: (
      <>
        <path d="M12 164h376v-12h-376zM40 152v-22h60v22zM310 152v-32h16v32z" />
      </>
    ),
    furniture: (
      <>
        <path d="M36 244h86v6h-6v28h-6v-28h-62v28h-6v-28h-6z" />
        <path d="M80 220h32v18h-13v6h-6v-6h-13z" />
        <path d="M280 244h86v6h-6v28h-6v-28h-62v28h-6v-28h-6z" />
        <path d="M314 238v-6h7v-7a8 8 0 1 1 10 0v7h7v6z" />
        <path d="M36 348h52v12h20l12 14v14h-84z" />
        <circle cx="54" cy="388" r="7" />
        <circle cx="102" cy="388" r="7" />
        <path d="M280 338h34v56h-34zM320 350h34v44h-34z" />
      </>
    ),
  },
  {
    id: 'hire-to-retire',
    name: 'Hire to retire',
    rooms: ['Hiring', 'Employee file', 'Exit', 'Payroll'],
    exceptionRoom: 3,
    exceptionLabel: 'Still paid',
    title: 'Stop pay after exit',
    description: 'Look for pay after termination, duplicate employees and compensation changes without approval.',
    roof: (
      <>
        <path d="M52 164v-34h296v34zM196 130v-10h8v10zM330 130v-60h4v60z" />
      </>
    ),
    furniture: (
      <>
        <path d="M36 244h86v6h-6v28h-6v-28h-62v28h-6v-28h-6z" />
        <path d="M80 220h32v18h-13v6h-6v-6h-13z" />
        <path d="M280 216h5v62h-5zM355 216h5v62h-5zM280 244h80v4h-80zM280 274h80v4h-80zM289 224h8v20h-8zM300 228h8v16h-8zM326 223h9v21h-9zM292 254h9v20h-9zM316 256h26v18h-26z" />
        <path d="M36 338h34v56h-34zM76 350h34v44h-34z" />
        <path d="M280 360h86v6h-6v28h-6v-28h-62v28h-6v-28h-6z" />
        <path d="M324 336h32v18h-13v6h-6v-6h-13z" />
      </>
    ),
  },
]

// Where Sherlock stands inside a building. Points without a room are the stairwell.
export const BUILDING_ROUTE: { x: number; y: number; room?: number }[] = [
  { x: 142, y: 278, room: 0 },
  { x: 258, y: 278, room: 1 },
  { x: 200, y: 278 },
  { x: 200, y: 394 },
  { x: 142, y: 394, room: 2 },
  { x: 258, y: 394, room: 3 },
]
export const LAST_BUILDING_STEP = BUILDING_ROUTE.length - 1

const ROOM_CORNERS = [
  { x: 28, y: 172 },
  { x: 214, y: 172 },
  { x: 28, y: 288 },
  { x: 214, y: 288 },
]

function walkDistance(step: number) {
  if (step <= 0) return 0
  const from = BUILDING_ROUTE[step - 1]
  const to = BUILDING_ROUTE[step]
  return Math.abs(from.x - to.x) + Math.abs(from.y - to.y)
}

export function walkSeconds(step: number) {
  return walkDistance(step) / 200
}

export function CitySkyline() {
  return (
    <>
      <path
        d="M-900 400V221h51V400zM-825 400V255h75V400zM-750 400V181h105V400zM-621 400V203h120V400zM-501 400V272h58V400zM-419 400V227h58V400zM-361 400V150h87V400zM-250 400V313h70V400zM-156 400V259h59V400zM-97 400V220h51V400zM-36 400V295h57V400zM21 400V270h120V400zM151 400V231h108V400zM259 400V201h65V400zM334 400V195h63V400zM397 400V309h64V400zM461 400V245h87V400zM572 400V239h67V400zM639 400V229h73V400zM712 400V205h55V400zM791 400V172h88V400zM879 400V163h69V400zM958 400V259h64V400zM1046 400V242h54V400zM1100 400V210h108V400zM1208 400V279h54V400zM1286 400V156h96V400z"
        fill="#10273f"
      />
      <path
        d="M-864 271v7M-869 257v7M-876 259v7M-784 274v7M-765 372v7M-794 273v7M-702 215v7M-678 301v7M-720 338v7M-567 243v7M-590 272v7M-535 242v7M-472 370v7M-485 296v7M-488 338v7M-376 368v7M-400 349v7M-393 352v7M-291 268v7M-340 334v7M-310 333v7M-199 367v7M-236 345v7M-232 338v7M-141 307v7M-137 285v7M-119 301v7M-83 300v7M-64 255v7M-70 290v7M-6 361v7M-6 309v7M-10 347v7M65 284v7M69 314v7M50 350v7M185 347v7M165 293v7M173 371v7M309 264v7M286 281v7M300 258v7M347 242v7M370 367v7M355 271v7M440 328v7M422 372v7M433 358v7M532 302v7M518 336v7M523 331v7M625 305v7M624 270v7M607 371v7M655 356v7M653 372v7M662 329v7M752 257v7M745 291v7M724 271v7M861 271v7M823 261v7M832 355v7M901 362v7M914 282v7M921 342v7M980 284v7M988 294v7M985 376v7M1082 333v7M1068 260v7M1059 292v7M1131 350v7M1153 306v7M1170 319v7M1242 377v7M1238 351v7M1241 370v7M1337 333v7M1357 288v7M1334 363v7"
        stroke="#d9b77c"
        strokeWidth="5"
        opacity="0.5"
      />
    </>
  )
}

export function ProcessBuilding({
  process,
  step,
  sherlockIsHere,
  onWatch,
  children,
}: {
  process: AuditProcess
  // The last route point reached, or -1 when the building has not been audited
  step: number
  sherlockIsHere: boolean
  onWatch: () => void
  children?: React.ReactNode
}) {
  const position = BUILDING_ROUTE[Math.max(step, 0)]
  const signColor = step >= 0 ? '#ffdfab' : '#8ea6c2'
  const roomIsLit = (room: number) => step >= BUILDING_ROUTE.findIndex((point) => point.room === room)
  const walkStyle = {
    transform: `translate(${position.x}px, ${position.y}px)`,
    transitionDuration: `${sherlockIsHere ? walkSeconds(step) : 0}s`,
  }
  const glow = 'transition-[fill,stroke] duration-[600ms] ease-[ease] motion-reduce:transition-none'
  const fade = 'transition-opacity duration-500 ease-[ease] motion-reduce:transition-none'
  const walk = 'transition-transform ease-linear motion-reduce:transition-none'

  return (
    <article className="flex flex-col">
      <svg
        viewBox="0 0 400 402"
        role="img"
        aria-label={`Cutaway building for ${process.name.toLowerCase()}. Sherlock checks ${process.rooms.join(', ').toLowerCase()} and flags one room.`}
        className="block h-auto w-full overflow-visible"
      >
        {children}
        <rect x="-3000" y="399" width="8000" height="4000" fill="#050e1a" />
        <g fill="#29486a">
          {process.roof}
          <path d="M20 164h360v236h-360z" />
        </g>
        <path d="M92 126v38M308 126v38" stroke="#29486a" strokeWidth="6" />
        <rect
          x="70"
          y="76"
          width="260"
          height="54"
          rx="6"
          fill="#0a1a2c"
          strokeWidth="3"
          className={glow}
          style={{ stroke: signColor }}
        />
        <text
          x="200"
          y="112"
          fontSize="27"
          fontWeight="600"
          textAnchor="middle"
          letterSpacing="-0.4"
          className={glow}
          style={{ fill: signColor }}
        >
          {process.name}
        </text>

        {ROOM_CORNERS.map((corner, room) => (
          <rect
            key={room}
            x={corner.x}
            y={corner.y}
            width="158"
            height="106"
            className={glow}
            style={{ fill: !roomIsLit(room) ? '#1a3550' : room === process.exceptionRoom ? '#ffb45c' : '#ffdfab' }}
          />
        ))}
        <path d="M186 172h28v222h-28z" fill="#122a43" />

        <defs>
          <radialGradient id={`lamp-${process.id}`}>
            <stop offset="0" stopColor="#e4f2ff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#8fc4f5" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className={fade} style={{ opacity: sherlockIsHere ? 1 : 0 }}>
          <circle cx="0" cy="-32" r="84" fill={`url(#lamp-${process.id})`} className={walk} style={walkStyle} />
        </g>

        <g fill="#0a1a2c">{process.furniture}</g>

        {process.rooms.map((roomName, room) => {
          const onLeft = room % 2 === 0
          const textX = ROOM_CORNERS[room].x + (onLeft ? 10 : 148)
          const textAnchor = onLeft ? 'start' : 'end'
          return (
            <g key={roomName} fontSize="15" textAnchor={textAnchor}>
              <text
                x={textX}
                y={ROOM_CORNERS[room].y + 21}
                fontWeight="600"
                className={glow}
                style={{ fill: roomIsLit(room) ? '#3b2a10' : '#a9bdd4' }}
              >
                {roomName}
              </text>
              {room === process.exceptionRoom && (
                <text
                  x={textX}
                  y={ROOM_CORNERS[room].y + 39}
                  fontWeight="700"
                  fill="#6b2a00"
                  className={fade}
                  style={{ opacity: roomIsLit(room) ? 1 : 0 }}
                >
                  {process.exceptionLabel}
                </text>
              )}
            </g>
          )
        })}

        <g stroke="#5fb0ff" strokeWidth="4" strokeLinecap="round">
          {BUILDING_ROUTE.slice(1).map((point, index) => {
            const from = BUILDING_ROUTE[index]
            const walked = step > index
            return (
              <line
                key={index}
                x1={from.x}
                y1={from.y - 4}
                x2={point.x}
                y2={point.y - 4}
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

        <g className={fade} style={{ opacity: sherlockIsHere ? 1 : 0 }}>
          <g className={walk} style={walkStyle}>
            <SherlockFigure transform="scale(0.86)" />
          </g>
        </g>
      </svg>

      <div className="relative px-[5%] pt-6 flex flex-col items-start gap-2.5">
        <h2 className="m-0 text-[22px] leading-[1.3] font-semibold tracking-[-0.015em]">{process.title}</h2>
        <p className="m-0 text-[16px] text-[#c5d2e1]">{process.description}</p>
        <button
          className="min-h-[44px] p-0 text-[16px] font-semibold text-[#c3e0fb] bg-transparent underline underline-offset-[5px]"
          type="button"
          onClick={onWatch}
          aria-label={`Watch the ${process.name.toLowerCase()} audit`}
        >
          Watch this audit
        </button>
      </div>
    </article>
  )
}
