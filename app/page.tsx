import { EvidenceExample } from '@/components/landing/evidence-example'
import { Hero } from '@/components/landing/hero'
import { HowItWorks } from '@/components/landing/how-it-works'
import { SunriseDemo } from '@/components/landing/sunrise-demo'

export default function LandingPage() {
  return (
    <div className="bg-white font-display text-[17px] leading-[1.55] text-[#081626] subpixel-antialiased [&_:focus-visible]:outline [&_:focus-visible]:outline-[3px] [&_:focus-visible]:outline-offset-[3px] [&_:focus-visible]:outline-[#5b9be8]">
      <Hero />
      <HowItWorks />
      <EvidenceExample />
      <section className="px-[clamp(20px,5vw,80px)] py-[120px]" id="review">
        <div className="max-w-[1240px] mx-auto flex flex-wrap items-center gap-x-24 gap-y-14">
          <div className="flex-[1_1_480px] min-w-0 border border-[#c9d4e2] rounded-[10px] p-[clamp(24px,3vw,40px)] text-[16px]">
            <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 mb-3.5 text-[15px]">
              <span className="text-[#4d5e76]">Draft finding, example data</span>
              <span className="font-semibold text-[#a34700]">Waiting for review</span>
            </div>
            <h3 className="mb-6 text-[24px] leading-[1.25] font-semibold tracking-[-0.015em] text-pretty">
              Approval was not consistently obtained before purchase commitment
            </h3>
            <dl className="m-0 flex flex-col gap-4">
              <div className="border-t border-[#d9e1eb] pt-3.5">
                <dt className="font-semibold">Criteria</dt>
                <dd className="m-0 text-[#42526b]">
                  Purchases above $50,000 require documented approval before the order is created.
                </dd>
              </div>
              <div className="border-t border-[#d9e1eb] pt-3.5">
                <dt className="font-semibold">Condition</dt>
                <dd className="m-0 text-[#42526b]">
                  3 of 147 tested transactions were approved after the order was created.
                </dd>
              </div>
              <div className="border-t border-[#d9e1eb] pt-3.5">
                <dt className="font-semibold">Risk</dt>
                <dd className="m-0 text-[#42526b]">The company may commit to purchases that nobody authorized.</dd>
              </div>
              <div className="border-t border-[#d9e1eb] pt-3.5">
                <dt className="font-semibold">Evidence</dt>
                <dd className="m-0 text-[#1d56b8]">3 purchase orders and 3 approval log entries</dd>
              </div>
            </dl>
          </div>
          <div className="flex-[1_1_400px] min-w-0">
            <h2 className="mb-8 text-[length:clamp(32px,3.4vw,46px)] leading-[1.08] font-semibold tracking-[-0.025em] text-balance">
              AI does the legwork. The auditor signs off.
            </h2>
            <div className="flex flex-col gap-6">
              <div>
                <h3 className="mb-1 text-[19px] font-semibold">Testing waits for approval</h3>
                <p className="m-0 text-[#42526b]">No control is tested until an auditor has approved it.</p>
              </div>
              <div>
                <h3 className="mb-1 text-[19px] font-semibold">Audit data stays separate</h3>
                <p className="m-0 text-[#42526b]">
                  Each investigation has its own dataset, and queries on it are read‑only.
                </p>
              </div>
              <div>
                <h3 className="mb-1 text-[19px] font-semibold">Gaps are reported</h3>
                <p className="m-0 text-[#42526b]">Every evidence requirement is marked met, partly met or missing.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <SunriseDemo />
    </div>
  )
}
