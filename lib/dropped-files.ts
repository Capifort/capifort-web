export interface PickedFile {
  file: File
  relativePath: string
}

export interface PickedUpload {
  files: PickedFile[]
  emptyFolders: string[]
  skippedCount: number
}

const SYSTEM_FILE_NAMES = ['.DS_Store', 'Thumbs.db', 'desktop.ini']

function isSystemFile(relativePath: string) {
  const segments = relativePath.split('/')
  const name = segments[segments.length - 1]
  return (
    SYSTEM_FILE_NAMES.includes(name) ||
    name.startsWith('~$') ||
    name.startsWith('._') ||
    segments.includes('__MACOSX')
  )
}

export function readPickedFiles(fileList: FileList | File[]): PickedUpload {
  const allFiles = Array.from(fileList).map((file) => ({ file, relativePath: file.webkitRelativePath || file.name }))
  const files = allFiles.filter((picked) => !isSystemFile(picked.relativePath))
  return { files, emptyFolders: [], skippedCount: allFiles.length - files.length }
}

function readAllEntries(directory: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = directory.createReader()
  const entries: FileSystemEntry[] = []
  // Chrome returns at most 100 entries per call: keep reading until a call returns none
  return new Promise((resolve, reject) => {
    const readNextChunk = () =>
      reader.readEntries((chunk) => {
        if (chunk.length === 0) return resolve(entries)
        entries.push(...chunk)
        readNextChunk()
      }, reject)
    readNextChunk()
  })
}

function readEntryFile(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file(resolve, reject))
}

async function walkEntry(entry: FileSystemEntry, parentPath: string, picked: PickedUpload): Promise<number> {
  const relativePath = parentPath ? `${parentPath}/${entry.name}` : entry.name
  if (isSystemFile(relativePath)) {
    picked.skippedCount += 1
    return 0
  }
  if (entry.isFile) {
    picked.files.push({ file: await readEntryFile(entry as FileSystemFileEntry), relativePath })
    return 1
  }
  if (!entry.isDirectory) return 0

  let keptCount = 0
  for (const child of await readAllEntries(entry as FileSystemDirectoryEntry)) {
    keptCount += await walkEntry(child, relativePath, picked)
  }
  if (keptCount === 0) picked.emptyFolders.push(relativePath)
  return keptCount + 1
}

export function readDroppedFiles(dataTransfer: DataTransfer): Promise<PickedUpload> {
  // Entries must be taken before the first await: the browser empties dataTransfer once the drop handler returns
  const entries = Array.from(dataTransfer.items)
    .filter((item) => item.kind === 'file')
    .map((item) => item.webkitGetAsEntry())
  if (entries.some((entry) => entry === null)) return Promise.resolve(readPickedFiles(dataTransfer.files))

  const picked: PickedUpload = { files: [], emptyFolders: [], skippedCount: 0 }
  return entries
    .reduce((previous, entry) => previous.then(() => walkEntry(entry as FileSystemEntry, '', picked)), Promise.resolve(0))
    .then(() => picked)
}
