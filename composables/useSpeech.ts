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
    recognition.maxAlternatives = 3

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
  function listen(targetWord: string): Promise<SpeechResult> {
    return new Promise((resolve, reject) => {
      if (!recognition) init()
      if (!recognition) {
        reject(new Error('SpeechRecognition not available'))
        return
      }

      isStarting.value = true
      isListening.value = false
      error.value = null

      const target = targetWord.toLowerCase().trim()
      let resolved = false
      let bestTranscript = ''
      let bestConfidence = 0

      const finish = (result: SpeechResult) => {
        if (resolved) return
        resolved = true
        lastResult.value = result
        isStarting.value = false
        isListening.value = false
        try { recognition.stop() } catch {}
        resolve(result)
      }

      // 麥克風真正啟動時才切成 listening 狀態
      recognition.onstart = () => {
        isStarting.value = false
        isListening.value = true
      }
      recognition.onaudiostart = () => {
        isStarting.value = false
        isListening.value = true
      }

      // 比對 transcript 是否含目標字
      const checkMatch = (text: string): boolean => {
        const clean = text.toLowerCase().replace(/[.,!?;:'"]/g, '').trim()
        if (!clean) return false
        // 完全相等、或包含為單字（避免誤觸 "applejack" 算 "apple"）
        const words = clean.split(/\s+/)
        return words.includes(target) || clean === target
      }

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        // 即時結果：只要中途偵測到目標字，馬上判定成功並停止
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i]
          for (let j = 0; j < result.length; j++) {
            const alt = result[j]
            const text = alt.transcript
            if (checkMatch(text)) {
              const conf = alt.confidence || 0.7
              if (conf > bestConfidence) {
                bestConfidence = conf
                bestTranscript = text
              }
              // 即時結果命中：給 3 顆星，立刻收
              if (!result.isFinal) {
                finish({
                  matched: true,
                  transcript: text,
                  confidence: conf,
                  stars: 3,
                })
                return
              }
            }
          }
          // 是最終結果但都沒命中：取最佳替代
          if (result.isFinal && !resolved) {
            const top = result[0]
            const matched = checkMatch(top.transcript)
            const conf = top.confidence || 0.5
            const stars = matched ? (conf >= 0.7 ? 3 : 2) : 0
            finish({
              matched,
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
        isStarting.value = false
        isListening.value = false
        const msg = event.error === 'no-speech'
          ? '沒聽到聲音，再試一次'
          : event.error === 'not-allowed'
            ? '需要麥克風權限'
            : event.error === 'aborted'
              ? ''   // 我們自己 stop 的，不算錯
              : `語音錯誤：${event.error}`
        if (msg) {
          error.value = msg
          reject(new Error(msg))
        } else {
          // 主動取消，當作沒有結果
          resolve({ matched: false, transcript: '', confidence: 0, stars: 0 })
        }
      }

      recognition.onend = () => {
        isStarting.value = false
        isListening.value = false
        if (!resolved) {
          // 自然結束但完全沒結果
          resolved = true
          resolve({
            matched: false,
            transcript: bestTranscript,
            confidence: bestConfidence,
            stars: 0,
          })
        }
      }

      try {
        recognition.start()
      } catch (e: any) {
        isListening.value = false
        error.value = e.message
        reject(e)
      }
    })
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
    lastResult,
    error,
    init,
    listen,
    speak,
    stop,
  }
}
