# 運動酸痛追蹤器 PWA

## 功能
- Android 手機友善介面，可安裝到主畫面
- 正面／背面人體區域點選，左右側分開
- 訓練日期、類型、內容、酸痛程度 1–5、備註
- 紀錄檢視、編輯、刪除、常見部位統計
- JSON 備份與還原
- Supabase Email Magic Link 登入與雲端同步
- Service Worker 基本離線快取

> 人體圖是第一版的示意性點選圖，不是醫療解剖圖；肌肉命名與點選區域會在後續版本精修。

## 部署到 GitHub Pages
1. 在 GitHub 建立一個 **Public** repository，例如 `muscle-soreness-tracker`。
2. 將本資料夾內所有檔案（包含 `.nojekyll`）上傳到 repository 根目錄。
3. Repository > Settings > Pages > Build and deployment，Source 選 `Deploy from a branch`，Branch 選 `main` / `/(root)`，儲存。
4. 等待部署完成，網址會是 `https://你的GitHub帳號.github.io/muscle-soreness-tracker/`。
5. GitHub Pages 提供 HTTPS，PWA 的安裝與 Service Worker 需要透過 HTTPS 網址使用。

## 設定 Supabase 雲端同步
1. 到 https://supabase.com 建立專案。
2. Project Dashboard > SQL Editor，貼上並執行 `schema.sql`。
3. Project Settings > API，複製 Project URL 和 publishable/anon key。
4. 開啟 App > 設定，貼上 URL 與 key，按「儲存連線設定」。
5. 在 Supabase Authentication > URL Configuration，將你的 GitHub Pages 網址加入 Redirect URLs（例如 `https://你的帳號.github.io/muscle-soreness-tracker/`）。
6. 在 Authentication > Sign In / Providers 確認 Email provider 開啟。
7. 回到 App，輸入 Email，按「寄送登入連結」，開啟信件中的連結完成登入。
8. 登入後可將本機紀錄與雲端資料合併同步。

## 安全提醒
- App 前端只使用 Supabase publishable key 或舊版 anon key；**絕對不要放 service_role / secret key**。
- SQL 已啟用 Row Level Security，使用者只能讀寫自己的紀錄。
- GitHub Pages repository 的程式碼是公開的；不要把個人紀錄、密碼或 secret key 寫進程式碼。
- 第一次正式使用前，建議先建立測試紀錄、登出再登入，確認同步正常。
- 雲端同步的衝突處理以 `updated_at` 較新的紀錄為準；刪除紀錄會刪除雲端該筆資料。
- 目前先以線上同步為主；若在離線狀態新增，紀錄會先留在本機。重新連線後可透過再次登入/重新載入觸發同步。建議定期匯出 JSON 備份。

## 本機測試
需要透過本機 HTTP server 測試 Service Worker，例如 VS Code Live Server；直接雙擊 `index.html` 不會啟用 PWA 安裝與 Service Worker。


## 肌肉圖資產（新版）

正面與背面肌肉圖位於 `assets/muscle_front.svg`、`assets/muscle_back.svg`。請保留 `assets` 資料夾結構一併上傳至 GitHub Pages；圖上的肌肉區域可直接點選，選取資料仍存於原本的 `muscleSorenessLogs_v1`，不會清除舊紀錄。
