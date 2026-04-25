# 🧚 LingoPet 精靈學單字

> 給孩子的國風精靈養成 × 英文單字學習 PWA

[![Live Demo](https://img.shields.io/badge/demo-online-success)](https://larrywithmanpower.github.io/lingopet/)
[![Deploy](https://github.com/larrywithmanpower/lingopet/actions/workflows/deploy.yml/badge.svg)](https://github.com/larrywithmanpower/lingopet/actions/workflows/deploy.yml)

🌐 **線上版**：[larrywithmanpower.github.io/lingopet](https://larrywithmanpower.github.io/lingopet/)

## ✨ 特色

- **5 隻國風主精靈 + 5 隻支線精靈**：白鹿、火龍、彩蝶、玉兔、狐妖（4 階段養成）
- **5 章互動故事**：每章嵌入單字挑戰，繪本式分鏡推進
- **語音辨識練發音**：Web Speech API + Samantha 高品質女聲示範
- **個人成長系統**：暱稱、頭像、等級、經驗值、頭銜
- **完整離線**：PWA 加到主畫面後可離線使用
- **零雲端費用**：資料存在裝置 IndexedDB，靜態網站部署在 GitHub Pages

## 📱 安裝到主畫面

### Android（Chrome / Edge）
1. 開啟 https://larrywithmanpower.github.io/lingopet/
2. 選單 → **「加到主畫面」** / **「安裝應用程式」**
3. 桌面出現 🧚 LingoPet 圖示

### iOS / iPadOS（**必須用 Safari**）
1. 用 **Safari** 開啟網址（Chrome / Firefox 在 iOS 都不能裝 PWA）
2. 點底部分享按鈕 ⤴
3. **「加入主畫面」**

### macOS（Safari 17+ / Chrome / Edge）
1. 用 Safari 17+：分享 → 加入 Dock
2. Chrome / Edge：網址列右側「安裝 LingoPet」按鈕

### Windows（Chrome / Edge）
1. 網址列右側「安裝 LingoPet」按鈕
2. 或選單 → 安裝 LingoPet

## 🎮 玩法說明

1. **第一次開啟**：精靈姊姊歡迎導覽 → 輸入暱稱 → 選擇頭像
2. **學單字**：聽 Samantha 念發音 → 對麥克風念出來 → 拿星星 + EXP
3. **故事任務**：跟著主角探險，嵌入單字挑戰
4. **養成精靈**：每學會 1 / 3 / 6 個字 → 觸發解鎖 / 進化 / 最終形態
5. **收集支線**：主精靈滿級後解鎖支線精靈

## 🏗️ 技術架構

```
Nuxt 3 (SSG, ssr: false)
├── @vite-pwa/nuxt    (PWA 支援)
├── @pinia/nuxt       (狀態管理)
├── Dexie.js          (IndexedDB 封裝)
├── Web Speech API    (語音辨識 + 合成)
└── 部署：GitHub Pages + Actions 自動 build
```

### 資料儲存

5 張 IndexedDB 表（透過 Dexie 包裝）：

| 表 | 內容 |
|----|------|
| `wordProgress` | 每個單字的答對次數、星星、最後複習時間 |
| `pets` | 精靈解鎖階段、進化時間 |
| `player` | 暱稱、頭像、總 EXP |
| `stories` | 章節進度（玩到第幾段、是否完成） |
| `dailyLogs` | 每日學習紀錄（規劃中） |

⚠️ 資料只存在裝置上，**換瀏覽器 / 換裝置不會同步**。

## 🛠️ 本機開發

```bash
# 安裝依賴
npm install

# 本機開發（http://localhost:3000）
npm run dev

# 產生靜態檔案（給 GitHub Pages 用）
NUXT_APP_BASE_URL=/lingopet/ npm run generate

# 預覽 production build
npx serve .output/public
```

## 🚀 部署

push 到 `main` → GitHub Actions 自動 build + 部署到 Pages（約 2 分鐘）

```bash
git push origin main
# 自動觸發 .github/workflows/deploy.yml
```

## 📅 開發階段

| 階段 | 範圍 | 狀態 |
|------|------|------|
| Stage 0 | 規劃 / 設計定案 | ✅ |
| Stage 1 | MVP + 基礎語音 + 5 章故事 | ✅ |
| Stage 2 | 離線語音（Vosk）+ 內容擴充到 300 字 | 規劃中 |
| Stage 3 | 長期動機機制（每日任務 / 季節活動） | 規劃中 |
| Stage 4 | Capacitor 包裝 + iOS/Android 上架 | 規劃中 |

## 🎨 設計風格

- **色調**：粉霧色（#FCEFEF）+ 米白（#FFFBF5）+ 鼠尾草綠（#B8C9A9）
- **字型**：圓體（Klee One / Noto Sans TC）
- **精靈視覺**：MVP 階段先用 emoji 占位，未來換 AI 生成的國風插畫

## 📝 授權

個人專案，僅供家用學習。

---

🤖 與 Claude Code 共同開發
