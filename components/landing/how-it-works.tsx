import { AuditorFigure, SherlockFigure } from '@/components/landing/figures'

export function HowItWorks() {
  return (
    <section className="bg-[#050e1a] text-white px-[clamp(20px,5vw,80px)] pt-[72px] pb-32" id="how">
      <div className="max-w-[1240px] mx-auto">
        <h2 className="mb-12 max-w-[760px] text-[length:clamp(34px,4vw,56px)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance">
          You set the brief. Sherlock does the legwork.
        </h2>
        <ol className="m-0 p-0 grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-x-6 gap-y-10">
          <li className="flex flex-col gap-[18px]">
            <svg
              className="block w-full h-auto rounded-[10px]"
              viewBox="0 0 290 230"
              role="img"
              aria-label="An auditor at a desk hands Sherlock an audit request"
            >
              <rect width="290" height="230" fill="#1a3550" />
              <path d="M0 206h290v24h-290z" fill="#0a1a2c" />
              <defs>
                <radialGradient id="h92">
                  <stop offset="0" stopColor="#ffdfab" stopOpacity="0.6" />
                  <stop offset="1" stopColor="#ffdfab" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="92" cy="120" r="111.0" fill="url(#h92)" />
              <circle cx="84" cy="126" r="13" fill="#5a3420" />
              <path d="M58 168c0-20 10-28 26-28s26 8 26 28z" fill="#c3e0fb" />
              <g fill="#0a1a2c">
                <path d="M30 172h124v6h-6v28h-6v-28h-100v28h-6v-28h-6z" />
              </g>
              <rect x="34" y="170" width="118" height="4" fill="#0a1a2c" />
              <rect x="106" y="34" width="166" height="56" rx="4" fill="#ffffff" />
              <g fill="#081626">
                <text x="118" y="58" fontSize="15" fontWeight="700">
                  Audit request
                </text>
                <text x="118" y="78" fontSize="14.5">
                  Payables, Jan to Jun
                </text>
              </g>
              <SherlockFigure transform="translate(222 205) scale(1.02)" />
              <path d="M0 206h290" stroke="#5fb0ff" strokeWidth="4" />
            </svg>
            <div>
              <h3 className="mb-1.5 text-[21px] leading-[1.3] font-semibold">
                <span className="text-[#7fbcff]">1</span>
                {'\u00a0 Describe the audit'}
              </h3>
              <p className="m-0 text-[16px] text-[#c5d2e1] text-pretty">
                Upload the files and state the scope in plain language.
              </p>
            </div>
          </li>
          <li className="flex flex-col gap-[18px]">
            <svg
              className="block w-full h-auto rounded-[10px]"
              viewBox="0 0 290 230"
              role="img"
              aria-label="An auditor approves a list of three controls"
            >
              <rect width="290" height="230" fill="#24476b" />
              <path d="M0 206h290v24h-290z" fill="#0a1a2c" />
              <defs>
                <radialGradient id="h96">
                  <stop offset="0" stopColor="#ffdfab" stopOpacity="0.6" />
                  <stop offset="1" stopColor="#ffdfab" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="96" cy="96" r="138.0" fill="url(#h96)" />
              <rect x="30" y="28" width="146" height="142" rx="4" fill="#ffffff" />
              <g fill="#081626">
                <text x="44" y="54" fontSize="15" fontWeight="700">
                  Controls to test
                </text>
                <path d="M44 78l5 6 10 -12" fill="none" stroke="#1d56b8" strokeWidth="3.500" />
                <text x="68" y="83" fontSize="14.5">
                  Approval
                </text>
                <path d="M44 104l5 6 10 -12" fill="none" stroke="#1d56b8" strokeWidth="3.500" />
                <text x="68" y="109" fontSize="14.5">
                  3-way match
                </text>
                <path d="M44 130l5 6 10 -12" fill="none" stroke="#1d56b8" strokeWidth="3.500" />
                <text x="68" y="135" fontSize="14.5">
                  Duplicates
                </text>
              </g>
              <g transform="rotate(-8 128 154)">
                <rect x="84" y="142" width="96" height="28" rx="4" fill="#ffffff" stroke="#a34700" strokeWidth="3" />
                <text x="132" y="161.500" fontSize="15" fontWeight="700" fill="#a34700" textAnchor="middle">
                  Approved
                </text>
              </g>
              <AuditorFigure transform="translate(232 205) scale(1.05)" shirtColor="#c3e0fb" />
              <path d="M0 206h290" stroke="#5fb0ff" strokeWidth="4" />
            </svg>
            <div>
              <h3 className="mb-1.5 text-[21px] leading-[1.3] font-semibold">
                <span className="text-[#7fbcff]">2</span>
                {'\u00a0 Approve the controls'}
              </h3>
              <p className="m-0 text-[16px] text-[#c5d2e1] text-pretty">
                Sherlock proposes what to test. Nothing is tested until an auditor approves it.
              </p>
            </div>
          </li>
          <li className="flex flex-col gap-[18px]">
            <svg
              className="block w-full h-auto rounded-[10px]"
              viewBox="0 0 290 230"
              role="img"
              aria-label="Sherlock finds the right record among shelves of files"
            >
              <rect width="290" height="230" fill="#2f557c" />
              <path d="M14 64h262v5h-262z" fill="#0a1a2c" />
              <rect x="20.0" y="39" width="9" height="25" fill="#0f2740" />
              <rect x="36.5" y="35" width="11" height="29" fill="#0f2740" />
              <rect x="53.0" y="37" width="13" height="27" fill="#0f2740" />
              <rect x="69.5" y="34" width="11" height="30" fill="#0f2740" />
              <rect x="86.0" y="36" width="9" height="28" fill="#0f2740" />
              <rect x="102.5" y="30" width="11" height="34" fill="#0f2740" />
              <rect x="119.0" y="28" width="13" height="36" fill="#0f2740" />
              <rect x="135.5" y="31" width="9" height="33" fill="#0f2740" />
              <rect x="152.0" y="36" width="9" height="28" fill="#0f2740" />
              <rect x="168.5" y="35" width="11" height="29" fill="#0f2740" />
              <rect x="185.0" y="32" width="9" height="32" fill="#0f2740" />
              <rect x="201.5" y="40" width="11" height="24" fill="#0f2740" />
              <rect x="218.0" y="34" width="9" height="30" fill="#0f2740" />
              <rect x="234.5" y="36" width="9" height="28" fill="#0f2740" />
              <rect x="251.0" y="29" width="13" height="35" fill="#0f2740" />
              <path d="M14 112h262v5h-262z" fill="#0a1a2c" />
              <rect x="20.0" y="86" width="9" height="26" fill="#0f2740" />
              <rect x="36.5" y="87" width="11" height="25" fill="#0f2740" />
              <rect x="53.0" y="81" width="13" height="31" fill="#0f2740" />
              <rect x="69.5" y="86" width="11" height="26" fill="#0f2740" />
              <rect x="86.0" y="75" width="13" height="37" fill="#0f2740" />
              <rect x="102.5" y="75" width="11" height="37" fill="#0f2740" />
              <rect x="119.0" y="87" width="9" height="25" fill="#0f2740" />
              <rect x="135.5" y="83" width="11" height="29" fill="#0f2740" />
              <rect x="152.0" y="76" width="9" height="36" fill="#0f2740" />
              <rect x="168.5" y="88" width="9" height="24" fill="#0f2740" />
              <rect x="185.0" y="83" width="9" height="29" fill="#0f2740" />
              <rect x="201.5" y="88" width="9" height="24" fill="#0f2740" />
              <rect x="218.0" y="80" width="11" height="32" fill="#0f2740" />
              <rect x="234.5" y="82" width="11" height="30" fill="#0f2740" />
              <rect x="251.0" y="87" width="13" height="25" fill="#0f2740" />
              <path d="M14 160h262v5h-262z" fill="#0a1a2c" />
              <rect x="20.0" y="133" width="9" height="27" fill="#0f2740" />
              <rect x="36.5" y="124" width="9" height="36" fill="#0f2740" />
              <rect x="53.0" y="136" width="11" height="24" fill="#0f2740" />
              <rect x="69.5" y="128" width="11" height="32" fill="#0f2740" />
              <rect x="86.0" y="132" width="9" height="28" fill="#0f2740" />
              <rect x="102.5" y="123" width="13" height="37" fill="#0f2740" />
              <rect x="119.0" y="129" width="13" height="31" fill="#0f2740" />
              <rect x="135.5" y="136" width="13" height="24" fill="#0f2740" />
              <rect x="152.0" y="134" width="9" height="26" fill="#0f2740" />
              <rect x="168.5" y="124" width="11" height="36" fill="#0f2740" />
              <rect x="185.0" y="130" width="13" height="30" fill="#0f2740" />
              <rect x="201.5" y="122" width="13" height="38" fill="#0f2740" />
              <rect x="218.0" y="126" width="13" height="34" fill="#0f2740" />
              <rect x="234.5" y="126" width="13" height="34" fill="#0f2740" />
              <rect x="251.0" y="136" width="13" height="24" fill="#0f2740" />
              <path d="M0 206h290v24h-290z" fill="#0a1a2c" />
              <defs>
                <radialGradient id="h170">
                  <stop offset="0" stopColor="#e4f2ff" stopOpacity="0.7" />
                  <stop offset="1" stopColor="#e4f2ff" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="170" cy="120" r="126.0" fill="url(#h170)" />
              <rect x="185" y="70" width="17" height="42" fill="#ffb45c" />
              <path d="M193 116C193 150 176 176 152 200" fill="none" stroke="#5fb0ff" strokeWidth="4" />
              <SherlockFigure transform="translate(132 205) scale(1.1)" />
              <path d="M0 206h290" stroke="#5fb0ff" strokeWidth="4" />
            </svg>
            <div>
              <h3 className="mb-1.5 text-[21px] leading-[1.3] font-semibold">
                <span className="text-[#7fbcff]">3</span>
                {'\u00a0 Collect the evidence'}
              </h3>
              <p className="m-0 text-[16px] text-[#c5d2e1] text-pretty">
                Agents match transactions to documents, run the tests and report what is missing.
              </p>
            </div>
          </li>
          <li className="flex flex-col gap-[18px]">
            <svg
              className="block w-full h-auto rounded-[10px]"
              viewBox="0 0 290 230"
              role="img"
              aria-label="At sunrise the auditor and Sherlock review the finding"
            >
              <rect width="290" height="230" fill="#ffc98a" />
              <path d="M0 0h290v96h-290z" fill="#f0a985" />
              <circle cx="216" cy="104" r="46" fill="none" stroke="#fff1d6" strokeWidth="15" />
              <path d="M150 206v-52h34v-22h30v40h26v-18h50v52z" fill="#5a6a86" />
              <path d="M0 206h290v24h-290z" fill="#0a1a2c" />
              <AuditorFigure transform="translate(60 205) scale(1.1)" shirtColor="#1d56b8" />
              <rect x="88" y="66" width="116" height="70" rx="4" fill="#ffffff" />
              <g fill="#081626">
                <text x="100" y="89" fontSize="15" fontWeight="700">
                  Finding
                </text>
                <text x="100" y="108" fontSize="14.5" fill="#a34700" fontWeight="600">
                  2 days late
                </text>
                <text x="100" y="126" fontSize="14.5" fill="#1d56b8">
                  4 sources
                </text>
              </g>
              <SherlockFigure transform="translate(252 205) scale(1.02)" />
              <path d="M0 206h290" stroke="#5fb0ff" strokeWidth="4" />
            </svg>
            <div>
              <h3 className="mb-1.5 text-[21px] leading-[1.3] font-semibold">
                <span className="text-[#7fbcff]">4</span>
                {'\u00a0 Make the call'}
              </h3>
              <p className="m-0 text-[16px] text-[#c5d2e1] text-pretty">
                Open any citation in the original file, then decide on the finding.
              </p>
            </div>
          </li>
        </ol>
      </div>
    </section>
  )
}
