export interface Player {
  getPlayerState(): number
  unMute(): void
  mute(): void
  playVideo(): void
  pauseVideo(): void
  destroy(): void
}

interface YouTubeAPI {
  Player: new (frame: HTMLIFrameElement, options: {
    events: { onReady: (event: { target: Player }) => void; onAutoplayBlocked: () => void }
  }) => Player
}

let loading: Promise<YouTubeAPI> | undefined
export function loadPlayerAPI() {
  const host = window as Window & { YT?: YouTubeAPI; onYouTubeIframeAPIReady?: () => void }
  if (host.YT?.Player) return Promise.resolve(host.YT)
  loading ??= new Promise<YouTubeAPI>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    host.onYouTubeIframeAPIReady = () => resolve(host.YT!)
    script.onerror = () => {
      loading = undefined
      reject(new Error('YouTube player API unavailable'))
    }
    document.head.append(script)
  })
  return loading
}
