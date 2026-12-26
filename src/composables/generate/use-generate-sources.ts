import { computed, ref, type Ref } from "vue"
import { toErrorMessage } from "../../utils/error-message"
import { assertGenerateSourceLimits, getPdfPageCount, type GenerateSourceFile } from "./source-extraction"
import { GENERATE_PLAN_LIMITS } from "./source-extraction/limits"
import { loadGeneratePlan, type GeneratePlan } from "./subscription"

type GenerateSourceOptions = {
  hasTauriInternals: boolean
  isWebPreview: Readonly<Ref<boolean>>
  operationBusy: Readonly<Ref<boolean>>
  formError: Ref<string | null>
}

export function useGenerateSources({ hasTauriInternals, isWebPreview, operationBusy, formError }: GenerateSourceOptions) {
  const plan = ref<GeneratePlan>('free')
  const sourceLimits = computed(() => GENERATE_PLAN_LIMITS[plan.value])
  type PickedPdf = { id: string; kind: 'pdf'; file: File; pages: number }
  type PickedImage = { id: string; kind: 'image'; file: File }

  const pickedPdfs = ref<PickedPdf[]>([])
  const pickedImages = ref<PickedImage[]>([])

  const ingestBusy = ref(false)
  const fileInputEl = ref<HTMLInputElement | null>(null)


  function sourceId() {
    return crypto.randomUUID()
  }

  function isPdfFile(file: File) {
    return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  }

  function isImageFile(file: File) {
    const name = file.name.toLowerCase()
    return file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/.test(name)
  }

  const totalPdfPages = computed(() => pickedPdfs.value.reduce((sum, p) => sum + p.pages, 0))
  const pickedCount = computed(() => pickedPdfs.value.length + pickedImages.value.length)
  const pickedAny = computed(() => pickedCount.value > 0)

  const pickedSummary = computed(() => {
    const pdfs = pickedPdfs.value.length
    const imgs = pickedImages.value.length
    const parts: string[] = []
    if (pdfs) parts.push(`${pdfs} PDF${pdfs === 1 ? '' : 's'}`)
    if (imgs) parts.push(`${imgs} image${imgs === 1 ? '' : 's'}`)
    return parts.length ? `Selected: ${parts.join(' · ')}` : ''
  })

  async function openPicker() {
    if (operationBusy.value || ingestBusy.value || isWebPreview.value) return
    formError.value = null
    if (!hasTauriInternals) { fileInputEl.value?.click(); return }
    ingestBusy.value = true
    try {
      const [{ open }, { readFile }] = await Promise.all([
        import('@tauri-apps/plugin-dialog'), import('@tauri-apps/plugin-fs'),
      ])
      const selected = await open({ multiple: true, directory: false, filters: [
        { name: 'PDF and images', extensions: ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tiff', 'avif', 'heic'] },
      ] })
      if (!selected) return
      const paths = Array.isArray(selected) ? selected : [selected]
      const files: File[] = []
      for (const path of paths) {
        const filename = path.split(/[\\/]/).at(-1) || 'source'
        const extension = filename.split('.').at(-1)?.toLowerCase()
        const mime = extension === 'pdf' ? 'application/pdf' : extension === 'jpg' ? 'image/jpeg' : `image/${extension}`
        files.push(new File([await readFile(path)], filename, { type: mime }))
      }
      await ingestPickedFiles(files)
    } catch (error) {
      formError.value = toErrorMessage(error, 'Could not read the selected files.')
    } finally { ingestBusy.value = false }
  }

  async function onPicked(e: Event) {
    formError.value = null
    const input = e.target
    if (!(input instanceof HTMLInputElement)) return
    const list = input.files
    if (!list) return

    const files = Array.from(list)
    input.value = ''
    await ingestPickedFiles(files)
  }

  async function ingestPickedFiles(files: File[]) {
    if (!files.length) return
    ingestBusy.value = true
    try {
      plan.value = await loadGeneratePlan()
      const pdfFiles = files.filter(isPdfFile)
      const imageFiles = files.filter((f) => !isPdfFile(f) && isImageFile(f))

      const pdfs = await Promise.all(
        pdfFiles.map(async (f): Promise<PickedPdf> => ({
          id: sourceId(),
          kind: 'pdf',
          file: f,
          pages: await getPdfPageCount(f)
        }))
      )

      const nextPdfs = [...pickedPdfs.value, ...pdfs]
      const nextImages: PickedImage[] = [
        ...pickedImages.value,
        ...imageFiles.map((f) => ({ id: sourceId(), kind: 'image' as const, file: f }))
      ]

      const total = nextPdfs.reduce((sum, p) => sum + p.pages, 0)
      assertGenerateSourceLimits({ pdfPages: total, imageCount: nextImages.length }, sourceLimits.value)

      pickedPdfs.value = nextPdfs
      pickedImages.value = nextImages
    } catch (err) {
      formError.value = toErrorMessage(err, 'Failed to process selected files.')
    } finally {
      ingestBusy.value = false
    }
  }

  function selectedGenerateSources(): GenerateSourceFile[] {
    return [
      ...pickedPdfs.value.map((source) => ({ id: source.id, kind: 'pdf' as const, file: source.file })),
      ...pickedImages.value.map((source) => ({ id: source.id, kind: 'image' as const, file: source.file }))
    ]
  }

  function resetSources() {
    pickedPdfs.value = []
    pickedImages.value = []
    if (fileInputEl.value) fileInputEl.value.value = ''
  }

  return {
    plan,
    sourceLimits,
    pickedPdfs,
    pickedImages,
    ingestBusy,
    fileInputEl,
    totalPdfPages,
    pickedCount,
    pickedAny,
    pickedSummary,
    openPicker,
    onPicked,
    resetSources,
    selectedGenerateSources,
  }
}
