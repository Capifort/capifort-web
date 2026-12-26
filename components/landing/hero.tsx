'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AUDIT_PROCESSES,
  BUILDING_ROUTE,
  CitySkyline,
  LAST_BUILDING_STEP,
  ProcessBuilding,
  walkSeconds,
} from '@/components/landing/process-building'

export function Hero() {
  const [activeBuilding, setActiveBuilding] = useState(0)
  const [step, setStep] = useState(0)
  const [auditedBuildings, setAuditedBuildings] = useState<number[]>([])
  const [playing, setPlaying] = useState(true)
  // False when the visitor asked to watch a single building
  const [touringAll, setTouringAll] = useState(true)

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setPlaying(false)
    setActiveBuilding(AUDIT_PROCESSES.length - 1)
    setStep(LAST_BUILDING_STEP)
    setAuditedBuildings(AUDIT_PROCESSES.map((_, index) => index))
  }, [])

  // Walks to the next point once Sherlock has arrived and spent a moment in the room
  useEffect(() => {
    if (!playing) return
    const roomPause = BUILDING_ROUTE[step].room === undefined ? 0 : step === LAST_BUILDING_STEP ? 1.8 : 1
    const timer = setTimeout(
      () => {
        if (step < LAST_BUILDING_STEP) {
          setStep(step + 1)
          return
        }
        setAuditedBuildings((audited) => [...audited, activeBuilding])
        if (touringAll && activeBuilding < AUDIT_PROCESSES.length - 1) {
          setActiveBuilding(activeBuilding + 1)
          setStep(0)
          return
        }
        setPlaying(false)
      },
      (walkSeconds(step) + roomPause) * 1000,
    )
    return () => clearTimeout(timer)
  }, [playing, step, activeBuilding, touringAll])

  const finished = !playing && auditedBuildings.includes(activeBuilding)
  const playLabel = playing ? 'Pause' : finished ? 'Replay' : 'Play'

  function handlePlayPause() {
    if (finished) {
      setAuditedBuildings([])
      setActiveBuilding(0)
      setStep(0)
      setTouringAll(true)
    }
    setPlaying(!playing)
  }

  function watchBuilding(index: number) {
    setAuditedBuildings((audited) => audited.filter((building) => building !== index))
    setActiveBuilding(index)
    setStep(0)
    setTouringAll(false)
    setPlaying(true)
  }

  return (
    <section
      className="relative overflow-hidden text-white bg-[linear-gradient(#071424_0%,#14304f_62%,#1f4a77_100%)] px-[clamp(20px,5vw,80px)] pb-[104px]"
      id="top"
    >
      <svg
        className="absolute left-0 top-0 w-full h-[560px]"
        aria-hidden="true"
        viewBox="0 0 1600 560"
        preserveAspectRatio="xMidYMin slice"
      >
        <path
          d="M1275 261h.1M1519 367h.1M1414 542h.1M59 476h.1M1589 255h.1M1329 53h.1M321 115h.1M761 480h.1M504 389h.1M1113 104h.1M1175 255h.1M26 221h.1M835 286h.1M372 398h.1M326 73h.1M284 455h.1M259 135h.1M3 5h.1M428 220h.1M339 170h.1M592 321h.1M407 552h.1M1388 209h.1M372 201h.1M784 305h.1M44 369h.1M849 169h.1M298 270h.1M133 339h.1M617 3h.1M1220 346h.1M135 317h.1M727 313h.1M984 323h.1M378 492h.1M967 180h.1M116 262h.1M46 366h.1M827 18h.1M1124 428h.1M749 385h.1M1184 9h.1M927 47h.1M1449 185h.1M1277 201h.1M243 251h.1M946 352h.1M1049 363h.1M1074 256h.1M1588 473h.1M221 376h.1M605 37h.1M886 93h.1M426 348h.1M1050 371h.1M303 348h.1M564 558h.1M188 319h.1M1404 324h.1M627 181h.1M160 152h.1M1476 316h.1M990 165h.1M1474 49h.1M165 546h.1M831 32h.1M486 352h.1M512 466h.1M1333 431h.1M298 57h.1M1307 33h.1M1010 342h.1M424 133h.1M1498 135h.1M1291 423h.1M218 172h.1M889 381h.1M305 60h.1M861 301h.1M289 464h.1M1270 173h.1M1069 464h.1M999 325h.1M981 280h.1M596 481h.1M826 150h.1M230 386h.1M1089 183h.1M1284 511h.1M693 184h.1M182 503h.1M557 527h.1M1122 514h.1M739 64h.1M1586 364h.1M1422 35h.1M1555 313h.1M744 287h.1M994 271h.1M1576 300h.1M696 182h.1M1189 11h.1M971 560h.1M1584 256h.1M667 280h.1M948 295h.1M1024 365h.1M712 280h.1M1319 353h.1M1511 418h.1"
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.45"
        />
      </svg>
      <header className="relative max-w-[1240px] mx-auto min-h-[88px] py-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <a className="flex items-center gap-3 min-h-[44px] text-white" href="#top">
          <span className="w-[26px] h-[26px] border-4 border-[#ffffff] rounded-full" aria-hidden="true"></span>
          <span className="text-[16px] font-medium tracking-[0.24em]">CAPIFORT</span>
        </a>
        <nav className="flex flex-wrap items-center gap-x-7 gap-y-1 text-[16px]" aria-label="Main">
          <a className="text-[#d3deeb] py-2.5" href="#top">
            Processes
          </a>
          <a className="text-[#d3deeb] py-2.5" href="#how">
            How it works
          </a>
          <a className="text-[#d3deeb] py-2.5" href="#evidence">
            Evidence
          </a>
          <a className="text-[#d3deeb] py-2.5" href="#review">
            Review and control
          </a>
          <Link className="text-white font-semibold border border-[#5d718c] rounded-[6px] px-5 py-[9px]" href="/login">
            Sign in
          </Link>
        </nav>
      </header>
      <div className="relative max-w-[1240px] mx-auto pt-16 flex flex-wrap items-end justify-between gap-x-16 gap-y-7">
        <h1 className="m-0 flex-[1_1_560px] min-w-0 max-w-[760px] text-[length:clamp(42px,5.6vw,80px)] leading-none font-semibold tracking-[-0.035em] text-balance">
          Every transaction leaves a trail. <span className="text-[#c3e0fb]">Sherlock follows it.</span>
        </h1>
        <div className="flex-[1_1_340px] max-w-[410px] flex flex-col gap-6">
          <p className="m-0 text-[19px] leading-[1.5] text-[#d3deeb] text-pretty">
            Capifort&apos;s AI agent tests controls across your business processes and shows the exact record behind
            every conclusion. Your auditors make the final call.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a className="bg-[#c3e0fb] text-[#081626] font-semibold rounded-[6px] px-6 py-[13px]" href="#demo">
              Request a demo
            </a>
            <button
              className="h-[52px] min-w-[92px] px-5 font-semibold text-white bg-transparent border border-[#7189a6] rounded-[6px]"
              type="button"
              onClick={handlePlayPause}
            >
              {playLabel}
            </button>
          </div>
        </div>
      </div>
      <div className="relative max-w-[1240px] mx-auto mt-2">
        <div className="relative grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-x-7 gap-y-6">
          {AUDIT_PROCESSES.map((process, index) => (
            <ProcessBuilding
              key={process.id}
              process={process}
              step={index === activeBuilding ? step : auditedBuildings.includes(index) ? LAST_BUILDING_STEP : -1}
              sherlockIsHere={index === activeBuilding}
              onWatch={() => watchBuilding(index)}
            >
              {index === 0 && <CitySkyline />}
            </ProcessBuilding>
          ))}
        </div>
      </div>
    </section>
  )
}
