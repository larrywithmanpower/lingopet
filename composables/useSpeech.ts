// 語音辨識封裝：Stage 1 用 Web Speech API
// 只判斷「有沒有念出單字」，不評分準確度
// Stage 2 會換成 Vosk-browser 做離線版

export interface SpeechResult {
  matched: boolean       // 是否說對單字
  transcript: string     // 實際聽到的內容
  confidence: number     // 信心度 0-1
  stars: number          // 給的星星數 0-3
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList
  resultIndex: number
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string
  message: string
}

declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

// 偏好的英文 voice 名單（依優先順序）
// 這些都是聽起來自然、適合教學的女聲
const PREFERRED_VOICES = [
  'Samantha',                    // Mac 內建，自然女聲（推薦）
  'Google US English',           // Chrome 雲端，現代清晰
  'Microsoft Aria Online',       // Edge 上的高品質
  'Google UK English Female',    // 英式女聲
  'Karen',                       // 澳洲女聲
  'Allison',
  'Ava',
  'Victoria',
]

let cachedVoice: SpeechSynthesisVoice | null = null

// 麥克風權限預熱：避免 recognition.start() 觸發授權對話框後不觸發 onstart 而卡住
let micWarmed = false
async function warmupMic(): Promise<boolean> {
  if (micWarmed) return true
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return true
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    // 立刻釋放，只是要先拿到權限授權狀態
    stream.getTracks().forEach(t => t.stop())
    micWarmed = true
    return true
  } catch (err) {
    console.error('getUserMedia 失敗:', err)
    return false
  }
}

// 編輯距離（容錯比對用）
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length
  if (m === 0) return n
  if (n === 0) return m
  const dp: number[] = Array(n + 1).fill(0).map((_, j) => j)
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]!
    dp[0] = i
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j]!
      dp[j] = a[i - 1] === b[j - 1] ? prev : Math.min(prev, dp[j - 1]!, dp[j]!) + 1
      prev = tmp
    }
  }
  return dp[n]!
}

function pickBestVoice(): SpeechSynthesisVoice | null {
  if (cachedVoice) return cachedVoice
  if (typeof window === 'undefined') return null
  const voices = window.speechSynthesis.getVoices()
  if (voices.length === 0) return null

  // 依偏好順序找
  for (const name of PREFERRED_VOICES) {
    const v = voices.find(voice => voice.name.includes(name))
    if (v) {
      cachedVoice = v
      return v
    }
  }
  // 找不到時回傳第一個 en-US
  const fallback = voices.find(v => v.lang === 'en-US') || voices.find(v => v.lang.startsWith('en'))
  cachedVoice = fallback || null
  return fallback || null
}

export function useSpeech() {
  const isSupported = ref(false)
  const isStarting = ref(false)   // 已點擊但麥克風還沒真正開始
  const isListening = ref(false)  // 麥克風真的在聽（onstart 後才為 true）
  const retryAttempt = ref(0)     // 自動重試次數（0 = 第一次嘗試，1 起為重試）
  const lastResult = ref<SpeechResult | null>(null)
  const error = ref<string | null>(null)

  let recognition: any = null

  // 初始化（只在 client 端）
  function init() {
    if (import.meta.server) return
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      isSupported.value = false
      error.value = '此瀏覽器不支援語音辨識，請用 Chrome 或 Edge'
      return
    }
    isSupported.value = true
    recognition = new SR()
    recognition.lang = 'en-US'
    recognition.continuous = false
    // 開啟即時結果，讓我們可以在使用者還沒說完前就知道有沒有說對
    recognition.interimResults = true
    // 拉高備選數量，讓模糊比對有更多機會命中
    recognition.maxAlternatives = 5

    // 預載 voices（首次取會是空的，要監聽 voiceschanged）
    if ('speechSynthesis' in window) {
      // 先觸發一次取列表
      window.speechSynthesis.getVoices()
      window.speechSynthesis.onvoiceschanged = () => {
        cachedVoice = null
        pickBestVoice()
      }
    }
  }

  // 念出某個目標單字並判斷
  // 內建 no-speech 自動重試（最多 3 趟）以提升敏感度
  async function listen(targetWord: string): Promise<SpeechResult> {
    if (!recognition) init()
    if (!recognition) throw new Error('SpeechRecognition not available')

    // 預先取得麥克風權限：避免 recognition.start() 後卡在等授權
    await warmupMic()

    const target = targetWord.toLowerCase().trim()

    // 比對 transcript：回傳 'exact'（完全命中）/ 'fuzzy'（容錯命中）/ 'none'
    const matchLevel = (text: string): 'exact' | 'fuzzy' | 'none' => {
      const clean = text.toLowerCase().replace(/[.,!?;:'"]/g, '').trim()
      if (!clean) return 'none'
      const words = clean.split(/\s+/)
      if (words.includes(target) || clean === target) return 'exact'
      // 容錯：target 至少 3 字母才開放，距離隨字長放寬
      if (target.length >= 3) {
        const allowed = target.length <= 4 ? 1 : target.length <= 7 ? 2 : 3
        if (words.some(w => levenshtein(w, target) <= allowed)) return 'fuzzy'
      }
      return 'none'
    }

    const MAX_ATTEMPTS = 3
    const ONSTART_TIMEOUT = 4000

    // 跑單次辨識，回傳結果與是否該重試（no-speech）
    const runOnce = (): Promise<{ result: SpeechResult; retryNoSpeech: boolean }> =>
      new Promise((resolve) => {
        let resolved = false
        let bestTranscript = ''
        let bestConfidence = 0
        let startTimer: ReturnType<typeof setTimeout> | null = null

        isStarting.value = true
        isListening.value = false
        error.value = null

        const cleanup = () => {
          if (startTimer) { clearTimeout(startTimer); startTimer = null }
        }

        const finish = (result: SpeechResult, retryNoSpeech = false) => {
          if (resolved) return
          resolved = true
          cleanup()
          isStarting.value = false
          isListening.value = false
          try { recognition.stop() } catch {}
          resolve({ result, retryNoSpeech })
        }

        recognition.onstart = () => {
          cleanup()
          isStarting.value = false
          isListening.value = true
        }
        recognition.onaudiostart = () => {
          cleanup()
          isStarting.value = false
          isListening.value = true
        }

        recognition.onresult = (event: SpeechRecognitionEvent) => {
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i]
            for (let j = 0; j < result.length; j++) {
              const alt = result[j]
              const text = alt.transcript
              const level = matchLevel(text)
              if (level !== 'none') {
                const conf = alt.confidence || 0.7
                if (conf > bestConfidence) {
                  bestConfidence = conf
                  bestTranscript = text
                }
                // 即時結果命中：完全命中給 3 顆星，容錯命中給 2 顆星
                if (!result.isFinal) {
                  finish({
                    matched: true,
                    transcript: text,
                    confidence: conf,
                    stars: level === 'exact' ? 3 : 2,
                  })
                  return
                }
              }
            }
            // 最終結果：用首選 alt 評級
            if (result.isFinal && !resolved) {
              const top = result[0]
              const level = matchLevel(top.transcript)
              const conf = top.confidence || 0.5
              let stars = 0
              if (level === 'exact') stars = conf >= 0.7 ? 3 : 2
              else if (level === 'fuzzy') stars = 2
              finish({
                matched: level !== 'none',
                transcript: top.transcript,
                confidence: conf,
                stars,
              })
              return
            }
          }
        }

        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          if (resolved) return
          resolved = true
          cleanup()
          isStarting.value = false
          isListening.value = false
          if (event.error === 'no-speech') {
            // 標記要重試，外層決定是否再跑
            resolve({
              result: { matched: false, transcript: '', confidence: 0, stars: 0 },
              retryNoSpeech: true,
            })
            return
          }
          const msg = event.error === 'not-allowed'
            ? '需要麥克風權限'
            : event.error === 'aborted'
              ? ''
              : `語音錯誤：${event.error}`
          if (msg) error.value = msg
          resolve({
            result: { matched: false, transcript: '', confidence: 0, stars: 0 },
            retryNoSpeech: false,
          })
        }

        recognition.onend = () => {
          isStarting.value = false
          isListening.value = false
          if (!resolved) {
            resolved = true
            cleanup()
            resolve({
              result: {
                matched: false,
                transcript: bestTranscript,
                confidence: bestConfidence,
                stars: 0,
              },
              retryNoSpeech: false,
            })
          }
        }

        // onstart 逾時保護：4 秒沒觸發就主動 abort，避免永遠卡住「準備中」
        startTimer = setTimeout(() => {
          if (!resolved && isStarting.value) {
            try { recognition.abort() } catch {}
            // 視為 no-speech 觸發重試
            resolved = true
            isStarting.value = false
            isListening.value = false
            resolve({
              result: { matched: false, transcript: '', confidence: 0, stars: 0 },
              retryNoSpeech: true,
            })
          }
        }, ONSTART_TIMEOUT)

        try {
          recognition.start()
        } catch (e: any) {
          cleanup()
          // 已經在跑了：abort 後再開
          if (/already started/i.test(e?.message || '')) {
            try { recognition.abort() } catch {}
            setTimeout(() => {
              try { recognition.start() } catch (err: any) {
                error.value = err.message
                resolve({
                  result: { matched: false, transcript: '', confidence: 0, stars: 0 },
                  retryNoSpeech: false,
                })
              }
            }, 100)
            return
          }
          isStarting.value = false
          error.value = e?.message || String(e)
          resolve({
            result: { matched: false, transcript: '', confidence: 0, stars: 0 },
            retryNoSpeech: false,
          })
        }
      })

    // 主迴圈：no-speech 最多自動重試 MAX_ATTEMPTS 次
    retryAttempt.value = 0
    let last: SpeechResult = { matched: false, transcript: '', confidence: 0, stars: 0 }
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      retryAttempt.value = attempt - 1
      const { result, retryNoSpeech } = await runOnce()
      last = result
      if (result.matched || !retryNoSpeech) break
      // 沒聽到聲音：稍候 250ms 再開（讓 audio engine 重置）
      await new Promise(res => setTimeout(res, 250))
    }
    retryAttempt.value = 0
    if (!last.matched && !last.transcript && !error.value) {
      error.value = '沒聽到聲音，靠近麥克風大聲再唸一次'
    }
    lastResult.value = last
    return last
  }

  // 用 SpeechSynthesis 念給孩子聽（示範發音）
  function speak(word: string) {
    if (import.meta.server) return
    if (!('speechSynthesis' in window)) return

    const utter = new SpeechSynthesisUtterance(word)
    const voice = pickBestVoice()
    if (voice) {
      utter.voice = voice
      utter.lang = voice.lang
    } else {
      utter.lang = 'en-US'
    }
    utter.rate = 0.9     // 稍慢讓孩子聽清楚（不要太慢，太慢反而怪）
    utter.pitch = 1.0    // 自然音調，不刻意拉高
    utter.volume = 1.0

    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utter)
  }

  function stop() {
    if (recognition && (isListening.value || isStarting.value)) {
      recognition.stop()
      isStarting.value = false
      isListening.value = false
    }
  }

  return {
    isSupported,
    isStarting,
    isListening,
    retryAttempt,
    lastResult,
    error,
    init,
    listen,
    speak,
    stop,
  }
}
