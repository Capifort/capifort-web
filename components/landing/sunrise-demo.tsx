'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AuditorFigure, SherlockFigure } from '@/components/landing/figures'
import { joinWaitlist } from '@/lib/waitlist-api'

export function SunriseDemo() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setStatusMessage('')
    try {
      await joinWaitlist(email)
      setEmail('')
      setStatusMessage('Request received. We will be in touch.')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Your request was not sent. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      className="relative overflow-hidden text-white bg-[linear-gradient(#17375a_0%,#2f557c_40%,#c98f78_66%,#ffc98a_80%)] px-[clamp(20px,5vw,80px)] pt-28 pb-8"
      id="demo"
    >
      <div className="relative z-10 max-w-[1240px] mx-auto flex flex-wrap items-end justify-between gap-x-20 gap-y-10">
        <div className="flex-[1_1_480px] max-w-[640px]">
          <h2 className="mb-4 text-[length:clamp(38px,4.8vw,68px)] leading-[1.02] font-semibold tracking-[-0.033em] text-balance">
            Give Sherlock its first case
          </h2>
          <p className="m-0 text-[19px] text-[#e3ebf5]">
            Leave your work email and we will arrange a walkthrough on a process you audit.
          </p>
        </div>
        <form className="flex-[1_1_380px] max-w-[480px] flex flex-col gap-2.5" onSubmit={handleSubmit}>
          <label className="font-semibold" htmlFor="email">
            Work email
          </label>
          <div className="flex flex-wrap gap-2.5">
            <input
              className="flex-[1_1_220px] min-w-0 h-[52px] text-[#081626] bg-white rounded-[6px] px-4"
              id="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              required
              autoComplete="email"
            />
            <button
              className="h-[52px] font-semibold text-[#081626] bg-[#c3e0fb] rounded-[6px] px-6"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Sending…' : 'Request a demo'}
            </button>
          </div>
          <p className="m-0 min-h-[26px] text-[#c3e0fb]" role="status">
            {statusMessage}
          </p>
        </form>
      </div>
      <div className="max-w-[1240px] mx-auto mt-6">
        <svg
          className="relative block w-full min-h-[220px] h-auto overflow-visible"
          viewBox="0 0 1240 330"
          role="img"
          aria-label="The auditor and Sherlock stand on a roof as a ring-shaped sun rises over the city"
        >
          <circle cx="830" cy="190" r="118" fill="none" stroke="#fff1d6" strokeWidth="34" />
          <path
            d="M-1200 330V284h77V330zM-1099 330V248h51V330zM-1038 330V190h77V330zM-951 330V259h50V330zM-877 330V186h54V330zM-799 330V173h90V330zM-709 330V243h51V330zM-648 330V236h92V330zM-556 330V188h63V330zM-469 330V145h80V330zM-389 330V167h80V330zM-285 330V161h79V330zM-206 330V192h54V330zM-128 330V264h107V330zM3 330V248h88V330zM91 330V191h117V330zM232 330V174h67V330zM299 330V280h108V330zM417 330V220h83V330zM500 330V191h82V330zM606 330V255h72V330zM702 330V164h55V330zM781 330V153h78V330zM859 330V173h58V330zM941 330V224h89V330zM1054 330V193h109V330zM1163 330V268h108V330zM1295 330V240h72V330zM1377 330V253h52V330zM1429 330V247h80V330zM1519 330V240h63V330zM1606 330V261h61V330zM1667 330V192h119V330zM1810 330V266h92V330zM1926 330V274h58V330zM2008 330V172h63V330zM2081 330V160h63V330zM2144 330V261h81V330zM2249 330V261h105V330zM2354 330V256h115V330zM2469 330V212h67V330z"
            fill="#54627f"
          />
          <path
            d="M-1162 298v7M-1142 304v7M-1137 304v7M-1077 301v7M-1078 298v7M-1074 306v7M-1000 286v7M-1009 293v7M-996 264v7M-915 300v7M-915 281v7M-937 306v7M-837 291v7M-859 228v7M-865 215v7M-770 251v7M-757 301v7M-741 190v7M-672 283v7M-695 293v7M-693 262v7M-617 292v7M-570 253v7M-625 292v7M-521 272v7M-521 249v7M-509 236v7M-449 243v7M-456 171v7M-457 212v7M-335 296v7M-377 307v7M-328 256v7M-228 250v7M-223 232v7M-270 182v7M-166 266v7M-170 308v7M-177 272v7M-101 287v7M-44 293v7M-42 286v7M52 267v7M19 269v7M43 307v7M115 245v7M141 206v7M173 263v7M266 302v7M275 310v7M280 238v7M318 308v7M325 300v7M329 299v7M459 292v7M476 295v7M445 278v7M522 230v7M562 279v7M556 277v7M654 307v7M640 275v7M625 310v7M735 300v7M714 205v7M717 205v7M837 282v7M838 294v7M839 287v7M890 227v7M875 188v7M888 295v7M1011 272v7M991 310v7M994 244v7M1085 227v7M1093 277v7M1106 232v7M1194 299v7M1185 290v7M1229 296v7M1315 279v7M1317 267v7M1339 282v7M1402 293v7M1407 279v7M1405 276v7M1467 275v7M1491 294v7M1494 290v7M1547 283v7M1553 256v7M1564 294v7M1625 289v7M1624 304v7M1636 299v7M1701 229v7M1721 218v7M1712 298v7M1861 308v7M1859 288v7M1865 297v7M1957 308v7M1949 309v7M1944 294v7M2046 301v7M2034 257v7M2021 190v7M2113 218v7M2097 191v7M2117 284v7M2195 276v7M2162 305v7M2197 276v7M2295 291v7M2331 281v7M2315 308v7M2414 270v7M2389 298v7M2407 277v7M2484 228v7M2510 271v7M2509 240v7"
            stroke="#ffe2b3"
            strokeWidth="5"
            opacity="0.8"
          />
          <path d="M250 330v-116h-14v-12h420v12h-14v116z" fill="#10273f" />
          <path d="M290 202v-34h54v34zM366 202v-18h26v18z" fill="#10273f" />
          <path
            d="M282 238h24v20h-24zM334 238h24v20h-24zM386 238h24v20h-24zM542 238h24v20h-24zM594 238h24v20h-24zM334 282h24v20h-24zM438 282h24v20h-24zM542 282h24v20h-24z"
            fill="#ffdfab"
          />
          <AuditorFigure transform="translate(478 202) scale(1.05)" shirtColor="#1d56b8" />
          <SherlockFigure transform="translate(552 203) scale(1.1)" />
          <rect x="-3000" y="329" width="8000" height="3000" fill="#050e1a" />
        </svg>
      </div>
      <div className="relative max-w-[1240px] mx-auto">
        <footer className="pt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-[15px] text-[#b3c1d3]">
          <span>© 2026 Capifort. All rights reserved.</span>
          <nav className="flex flex-wrap gap-x-7 gap-y-1" aria-label="Footer">
            <Link className="text-[#d3deeb] py-2.5" href="/login">
              Sign in
            </Link>
            <a className="text-[#d3deeb] py-2.5" href="#top">
              Help
            </a>
            <a className="text-[#d3deeb] py-2.5" href="#top">
              Privacy
            </a>
            <a className="text-[#d3deeb] py-2.5" href="#top">
              Terms
            </a>
          </nav>
        </footer>
      </div>
    </section>
  )
}
