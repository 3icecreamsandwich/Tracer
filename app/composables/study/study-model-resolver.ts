import { shallowRef, type Ref } from "vue"

export function createStudyModelResolver(fallbackModelIds: Readonly<Ref<string[]>>) {
  const cachedModel = shallowRef<{ id: string; model: any } | null>(null)
  const cachedModelPromise = shallowRef<{
    id: string
    promise: Promise<any>
  } | null>(null)

  return async function resolveModel(modelId: string, fallbacks = fallbackModelIds.value) {
    const route = [modelId, ...fallbacks]
    const cacheId = route.join("\n")
    const cached = cachedModel.value
    if (cached?.id === cacheId) return cached.model
    const existing = cachedModelPromise.value
    const promise =
      existing?.id === cacheId
        ? existing.promise
        : import("~/composables/ai/registry")
            .then(({ resolveAiModel }) => resolveAiModel(route))
            .finally(() => {
              if (cachedModelPromise.value?.id === cacheId) {
                cachedModelPromise.value = null
              }
            })
    if (existing?.id !== cacheId) {
      cachedModelPromise.value = { id: cacheId, promise }
    }
    const model = await promise
    cachedModel.value = { id: cacheId, model }
    return model
  }
}
