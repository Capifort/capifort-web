import { Circle, Document, Font, Page, pdf, StyleSheet, Svg, Text, View } from '@react-pdf/renderer'
import { controlLabel } from '@/components/sherlock/audit-controls'
import type { AuditControl, AuditState } from '@/lib/audit-events'

// The PDF standard fonts have no rupee sign, so the document carries its own Inter
Font.register({
  family: 'Inter',
  fonts: [
    { src: '/fonts/Inter-Regular.ttf', fontWeight: 400 },
    { src: '/fonts/Inter-SemiBold.ttf', fontWeight: 600 },
  ],
})

// Words stay whole; only something too long for a line, such as a url, is broken
Font.registerHyphenationCallback((word) => (word.length > 60 ? word.match(/.{1,30}/gu) || [word] : [word]))

const styles = StyleSheet.create({
  page: { paddingTop: 88, paddingBottom: 56, paddingHorizontal: 44, fontFamily: 'Inter', fontSize: 10, lineHeight: 1.5, color: '#0f172a' },
  header: { position: 'absolute', top: 0, left: 0, right: 0, height: 60, paddingHorizontal: 44, flexDirection: 'row', alignItems: 'center', backgroundColor: '#0a0b0f' },
  wordmark: { marginLeft: 10, color: '#ffffff', fontSize: 11, fontWeight: 600, letterSpacing: 2.6, lineHeight: 1 },
  title: { fontSize: 20, fontWeight: 600, lineHeight: 1.3 },
  request: { marginTop: 6, color: '#475569' },
  meta: { marginTop: 6, fontSize: 9, color: '#475569' },
  control: { marginTop: 22, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#dedbd2' },
  controlLine: { flexDirection: 'row', justifyContent: 'space-between', fontSize: 9, color: '#475569' },
  objective: { marginTop: 4, fontSize: 13, fontWeight: 600, lineHeight: 1.4 },
  heading: { marginTop: 10, marginBottom: 3, fontSize: 9, fontWeight: 600 },
  paragraph: { marginBottom: 4, color: '#334155' },
  item: { flexDirection: 'row', marginBottom: 3, color: '#334155' },
  marker: { width: 20 },
  itemText: { flex: 1 },
  // Placed from the top of the 842pt page: with bottom, the renderer drew it over the header
  footer: { position: 'absolute', top: 806, left: 44, right: 44, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8, color: '#64748b' },
})

// Descriptions arrive as one block; a clause such as "(b)" after a full stop starts a new paragraph
const paragraphsOf = (text: string) => text.split(/\n+|(?<=[.;:])\s+(?=\([a-z]\)\s)/).filter((paragraph) => paragraph.trim())

// Text shorter than this fits on one page, so it can be kept together; longer text must be free to split
const KEEP_TOGETHER_CHARS = 3000

function Paragraph({ text }: { text: string }) {
  return <Text style={styles.paragraph}>{text}</Text>
}

function ListItem({ marker, text }: { marker: string; text: string }) {
  return (
    <View style={styles.item} wrap={text.length > KEEP_TOGETHER_CHARS}>
      <Text style={styles.marker}>{marker}</Text>
      <Text style={styles.itemText}>{text}</Text>
    </View>
  )
}

function TextSection({ heading, text }: { heading: string; text: string }) {
  const [firstParagraph, ...otherParagraphs] = paragraphsOf(text)
  if (!firstParagraph) return null
  return (
    <View>
      <View wrap={firstParagraph.length > KEEP_TOGETHER_CHARS}>
        <Text style={styles.heading}>{heading}</Text>
        <Paragraph text={firstParagraph} />
      </View>
      {otherParagraphs.map((paragraph, index) => (
        <Paragraph key={index} text={paragraph} />
      ))}
    </View>
  )
}

function ListSection({ heading, items, isNumbered }: { heading: string; items: string[]; isNumbered?: boolean }) {
  if (items.length === 0) return null
  const markerFor = (index: number) => (isNumbered ? `${index + 1}.` : '•')
  return (
    <View>
      <View wrap={items[0].length > KEEP_TOGETHER_CHARS}>
        <Text style={styles.heading}>{heading}</Text>
        <ListItem marker={markerFor(0)} text={items[0]} />
      </View>
      {items.slice(1).map((item, index) => (
        <ListItem key={index} marker={markerFor(index + 1)} text={item} />
      ))}
    </View>
  )
}

function ControlSection({ audit, control }: { audit: AuditState; control: AuditControl }) {
  const conclusion = audit.conclusions[control.id]
  const [firstParagraph, ...otherParagraphs] = paragraphsOf(control.description)
  return (
    <View style={styles.control}>
      {/* The title stays with the start of its description */}
      <View wrap={(firstParagraph || '').length > KEEP_TOGETHER_CHARS}>
        <View style={styles.controlLine}>
          <Text>{control.isGenerated ? `${control.id}  |  Written by Sherlock` : control.id}</Text>
          <Text>{controlLabel(audit, control)}</Text>
        </View>
        <Text style={styles.objective}>{control.objective}</Text>
        {firstParagraph && <Text style={styles.heading}>Description</Text>}
        {firstParagraph && <Paragraph text={firstParagraph} />}
      </View>
      {otherParagraphs.map((paragraph, index) => (
        <Paragraph key={index} text={paragraph} />
      ))}
      <TextSection heading="Risk" text={control.risk} />
      <ListSection heading="Test steps" items={control.steps} isNumbered />
      <ListSection heading="Evidence needed" items={control.evidenceRequired} />
      {conclusion && <TextSection heading="Conclusion" text={conclusion.reason || 'Concluded without a note'} />}
    </View>
  )
}

export function ControlsDocument({ audit, question }: { audit: AuditState; question: string }) {
  const downloadedOn = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const approval = audit.isApproved ? 'approved' : 'not approved'
  return (
    <Document title="Audit controls" author="Capifort">
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Circle cx="12" cy="12" r="9" fill="none" stroke="#ffffff" strokeWidth={2.6} strokeDasharray="40 16.5" strokeLinecap="round" />
          </Svg>
          <Text style={styles.wordmark}>CAPIFORT</Text>
        </View>
        <View style={styles.footer} fixed>
          <Text>{`Controls version ${audit.controlVersion}, ${approval}`}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
        <Text style={styles.title}>Audit controls</Text>
        <Text style={styles.request}>{question}</Text>
        <Text style={styles.meta}>
          {`${audit.controls.length} ${audit.controls.length === 1 ? 'control' : 'controls'}. Version ${audit.controlVersion}, ${approval}. Downloaded ${downloadedOn}.`}
        </Text>
        {audit.controls.map((control) => (
          <ControlSection key={control.id} audit={audit} control={control} />
        ))}
      </Page>
    </Document>
  )
}

export async function downloadControlsPdf(audit: AuditState, question: string, auditId: string) {
  const file = await pdf(<ControlsDocument audit={audit} question={question} />).toBlob()
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `capifort-controls-${auditId.slice(0, 8)}-v${audit.controlVersion}.pdf`
  link.click()
  // Safari cancels the download if the url goes away in the same tick
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
