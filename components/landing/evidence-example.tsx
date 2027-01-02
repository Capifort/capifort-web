'use client'

import { useState } from 'react'

const EXCEPTION_COLOR = '#a34700'
const PASS_COLOR = '#1d56b8'

// Made-up orders for the public page
const ORDERS = [
  {
    id: 'PO-8392',
    amount: '$72,850',
    result: 'Exception',
    toneColor: EXCEPTION_COLOR,
    verdict: 'Approved two days after the order was created',
    createdPosition: '22%',
    approvedPosition: '62%',
    gapStart: '22%',
    gapWidth: '40%',
    createdDate: 'Jul 12, 2026',
    approvedDate: 'Jul 14, 2026',
    createdShort: 'Jul 12',
    approvedShort: 'Jul 14',
    orderCitation: 'PO-8392.pdf, page 2',
    approvalCitation: 'Approval log, row 928',
  },
  {
    id: 'PO-9122',
    amount: '$61,200',
    result: 'Pass',
    toneColor: PASS_COLOR,
    verdict: 'Approved the same day, before the order was created',
    createdPosition: '52%',
    approvedPosition: '36%',
    gapStart: '36%',
    gapWidth: '16%',
    createdDate: 'Aug 3, 2026, 14:40',
    approvedDate: 'Aug 3, 2026, 09:12',
    createdShort: 'Aug 3, 14:40',
    approvedShort: 'Aug 3, 09:12',
    orderCitation: 'PO-9122.pdf, page 1',
    approvalCitation: 'Approval log, row 1041',
  },
  {
    id: 'PO-9411',
    amount: '$84,100',
    result: 'Exception',
    toneColor: EXCEPTION_COLOR,
    verdict: 'Approved two days after the order was created',
    createdPosition: '22%',
    approvedPosition: '62%',
    gapStart: '22%',
    gapWidth: '40%',
    createdDate: 'Aug 9, 2026',
    approvedDate: 'Aug 11, 2026',
    createdShort: 'Aug 9',
    approvedShort: 'Aug 11',
    orderCitation: 'PO-9411.pdf, page 1',
    approvalCitation: 'Approval log, row 1107',
  },
]

export function EvidenceExample() {
  const [selectedOrder, setSelectedOrder] = useState(ORDERS[0])

  return (
    <section className="bg-[#e6eef7] px-[clamp(20px,5vw,80px)] py-[120px]" id="evidence">
      <div className="max-w-[1240px] mx-auto mb-12 flex flex-wrap items-end justify-between gap-x-16 gap-y-4">
        <h2 className="m-0 flex-[1_1_480px] max-w-[680px] text-[length:clamp(34px,4vw,56px)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance">
          Don&apos;t take the agent&apos;s word for it
        </h2>
        <p className="m-0 flex-[1_1_320px] max-w-[420px] text-[18px] text-[#42526b]">
          Every conclusion opens to the records behind it, down to the page or row.
        </p>
      </div>
      <section
        className="max-w-[1240px] mx-auto bg-white border border-[#c9d4e2] rounded-[10px] overflow-hidden shadow-[0_24px_60px_rgba(8,22,38,0.16)]"
        aria-label="Example control test"
      >
        <div className="px-7 py-5 border-b border-[#d9e1eb] flex flex-wrap justify-between gap-x-8 gap-y-1">
          <h2 className="m-0 text-[18px] leading-[1.4] font-semibold">
            Purchases above $50,000 need approval before the order is created
          </h2>
          <span className="text-[15px] text-[#4d5e76]">Example data</span>
        </div>
        <div className="flex flex-wrap">
          <div className="flex-[1_1_292px] bg-[#f2f5f9] p-4 flex flex-col gap-1.5">
            <p className="m-0 px-3 pt-1 pb-2 text-[15px] text-[#4d5e76]">Select an order to see its evidence</p>
            {ORDERS.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelectedOrder(order)}
                aria-pressed={order.id === selectedOrder.id}
                className={`flex items-center justify-between gap-3 rounded-[6px] border p-3 text-left text-[#081626] hover:border-[#5d718c] ${
                  order.id === selectedOrder.id ? 'border-[#081626] bg-white' : 'border-transparent'
                }`}
              >
                <span className="flex flex-col">
                  <span className="font-semibold">{order.id}</span>
                  <span className="text-[15px] tabular-nums text-[#4d5e76]">{order.amount}</span>
                </span>
                <span className="text-[15px] font-semibold" style={{ color: order.toneColor }}>
                  {order.result}
                </span>
              </button>
            ))}
          </div>

          <div className="flex-[999_1_560px] min-w-0 px-[clamp(20px,3vw,40px)] pt-7 pb-8 flex flex-col gap-7">
            <p
              className="m-0 text-[length:clamp(22px,2.2vw,28px)] leading-[1.25] font-semibold tracking-[-0.015em]"
              aria-live="polite"
              style={{ color: selectedOrder.toneColor }}
            >
              {selectedOrder.verdict}
            </p>

            <div className="relative h-28 text-[15px] leading-[1.3] tabular-nums">
              <div className="absolute left-0 right-0 top-[55px] h-0.5 bg-[#c9d4e2]"></div>
              <div
                className="absolute top-[52px] h-2"
                style={{
                  left: selectedOrder.gapStart,
                  width: selectedOrder.gapWidth,
                  background: selectedOrder.toneColor,
                }}
              ></div>
              <div
                className="absolute top-0 h-16 border-l-2 border-[#081626] pl-2.5 whitespace-nowrap"
                style={{ left: selectedOrder.createdPosition }}
              >
                <span className="block font-semibold">Order created</span>
                {selectedOrder.createdShort}
              </div>
              <div
                className="absolute top-12 h-16 border-l-2 border-[#081626] pl-2.5 pt-6 whitespace-nowrap"
                style={{ left: selectedOrder.approvedPosition }}
              >
                <span className="block font-semibold">Approved</span>
                {selectedOrder.approvedShort}
              </div>
            </div>

            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-5">
              <div className="border border-[#c9d4e2] rounded-[6px] px-5 py-[18px] flex flex-col gap-2.5 text-[16px]">
                <span className="font-semibold">Purchase order</span>
                <span className="flex justify-between gap-4">
                  <span className="text-[#4d5e76]">Amount</span>
                  <span className="tabular-nums">{selectedOrder.amount}</span>
                </span>
                <span className="flex justify-between gap-4 bg-[#dcecfc] -mx-2 px-2 py-1">
                  <span>Created</span>
                  <span className="font-semibold">{selectedOrder.createdDate}</span>
                </span>
                <span className="text-[#1d56b8] text-[15px]">{selectedOrder.orderCitation}</span>
              </div>
              <div className="border border-[#c9d4e2] rounded-[6px] px-5 py-[18px] flex flex-col gap-2.5 text-[16px]">
                <span className="font-semibold">Approval log</span>
                <span className="flex justify-between gap-4">
                  <span className="text-[#4d5e76]">Order</span>
                  <span>{selectedOrder.id}</span>
                </span>
                <span className="flex justify-between gap-4 bg-[#dcecfc] -mx-2 px-2 py-1">
                  <span>Approved</span>
                  <span className="font-semibold">{selectedOrder.approvedDate}</span>
                </span>
                <span className="text-[#1d56b8] text-[15px]">{selectedOrder.approvalCitation}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </section>
  )
}
