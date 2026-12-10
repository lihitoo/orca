import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store'
import type { OpenFile } from '@/store/slices/editor/types/open-file'
import { acquireEditorFileOperation } from '@/lib/editor/file-operations/editor-file-operation-owner'
import { editorTabFileAccess } from '@/lib/files/access/local-file-access'
import { readRuntimeFileContent } from '@/runtime/files/reads/runtime-file-read-client'
import { joinPath } from '@/lib/path'
import MediaViewer from './MediaViewer'

type PreviewState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; src: string; mimeType: string }

export function WorkingTreeAudioPreview({
  file,
  sectionPath
}: {
  file: OpenFile
  sectionPath?: string
}): React.JSX.Element {
  const t = useTranslate()
  const [state, setState] = useState<PreviewState>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const filePath = sectionPath ? joinPath(file.filePath, sectionPath) : file.filePath

  useEffect(() => {
    let cancelled = false
    setState({ kind: 'loading' })
    const load = async (): Promise<void> => {
      try {
        const operation = acquireEditorFileOperation(
          useAppStore.getState,
          file,
          sectionPath ? { filePath, worktreePath: file.filePath } : undefined
        )
        const result = await readRuntimeFileContent({
          ...operation.context,
          filePath,
          relativePath: sectionPath ?? file.relativePath,
          expectedExternalSshTargetId: file.externalSshTargetId,
          access: editorTabFileAccess(useAppStore.getState(), { ...file, filePath }),
          pageOversizedBinary: true
        })
        if (cancelled) {
          return
        }
        operation.assertCurrent()
        if (!result.mediaUrl || !result.mimeType?.startsWith('audio/')) {
          throw new Error(
            t(
              'mediaPreview.unavailable',
              'Unable to play this media file. The file may be unavailable or use an unsupported codec.'
            )
          )
        }
        setState({ kind: 'ready', src: result.mediaUrl, mimeType: result.mimeType })
      } catch (error) {
        if (!cancelled) {
          setState({
            kind: 'error',
            message: error instanceof Error ? error.message : String(error)
          })
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [file, filePath, sectionPath, attempt, t])

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="border-b border-border px-3 py-2 text-xs text-muted-foreground">
        {t('mediaPreview.workingTree', 'Previewing the current working file.')}
      </div>
      {state.kind === 'ready' ? (
        <div className="min-h-0 flex-1">
          <MediaViewer
            key={state.src}
            src={state.src}
            mimeType={state.mimeType}
            filePath={filePath}
            playbackCacheKey={null}
          />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center gap-3 p-4 text-sm text-muted-foreground">
          {state.kind === 'loading' ? (
            <span role="status">{t('mediaPreview.loading', 'Loading audio...')}</span>
          ) : (
            <>
              <span role="alert">{state.message}</span>
              <Button variant="outline" size="sm" onClick={() => setAttempt((value) => value + 1)}>
                {t('mediaPreview.retry', 'Retry')}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
