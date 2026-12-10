import { defineFixture } from '../../../component-fixtures/component-fixture'
import { makeRepo, makeWorktree } from '../../worktree-jump/worktree-jump-palette-test-fixtures'
import type { OpenFile } from '@/store/slices/editor/types/open-file'
import { ChangesModeView } from '../panel/ChangesModeView'

const repo = makeRepo()
const worktree = makeWorktree('audio-preview', 'Audio preview', {
  path: repo.path,
  hostId: 'local'
})
const file: OpenFile = {
  id: 'audio-preview',
  worktreeId: worktree.id,
  filePath: `${repo.path}/sound.wav`,
  relativePath: 'sound.wav',
  mode: 'edit',
  language: 'plaintext',
  isDirty: false,
  runtimeEnvironmentId: null
}
const store = {
  repos: [repo],
  worktreesByRepo: { [repo.id]: [worktree] },
  openFiles: [file]
}

function silentWavUrl(): string {
  const bytes = new Uint8Array(44 + 16_000)
  const header = new DataView(bytes.buffer)
  const text = (offset: number, value: string): void => {
    for (let index = 0; index < value.length; index++) {
      bytes[offset + index] = value.charCodeAt(index)
    }
  }
  text(0, 'RIFF')
  header.setUint32(4, bytes.length - 8, true)
  text(8, 'WAVEfmt ')
  header.setUint32(16, 16, true)
  header.setUint16(20, 1, true)
  header.setUint16(22, 1, true)
  header.setUint32(24, 8_000, true)
  header.setUint32(28, 16_000, true)
  header.setUint16(32, 2, true)
  header.setUint16(34, 16, true)
  text(36, 'data')
  header.setUint32(40, 16_000, true)
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
}

function renderPreview(): React.JSX.Element {
  return (
    <div className="h-40">
      <ChangesModeView
        activeFile={file}
        dc={{
          kind: 'binary',
          originalContent: '',
          modifiedContent: '',
          originalIsBinary: true,
          modifiedIsBinary: true
        }}
        modifiedContent=""
        activeConflictEntry={null}
        resolvedLanguage="plaintext"
        sideBySide={false}
        viewStateScopeId="audio-fixture"
        diffViewStateKey="audio-fixture"
        onContentChange={() => {}}
        onSave={async () => false}
      />
    </div>
  )
}

const ready = {
  store,
  setup: (): void => {
    const mediaUrl = silentWavUrl()
    Object.assign(window.api.fs, {
      readFile: async () => ({ content: '', isBinary: true, mediaUrl, mimeType: 'audio/wav' })
    })
  },
  render: renderPreview
}

export const desktop = defineFixture({ ...ready, width: 760 })
export const narrow = defineFixture({ ...ready, width: 320 })
export const unavailable = defineFixture({
  store,
  width: 320,
  setup: () => {
    Object.assign(window.api.fs, {
      readFile: async () => {
        throw new Error('File not found')
      }
    })
  },
  render: renderPreview
})
