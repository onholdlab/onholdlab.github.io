/* 在 X 的內建瀏覽器裡：它自己的按鈕和貼文面板蓋在網頁底部，剛打開時最多蓋住 142px，網頁量不到（使用者 2026-12-26 19:44 截圖）。
   做法：把底部的安全區當成 150px，要按的、要讀的都跟著往上讓。正本 js/x-app.js，每個作品的 <head> 整段照抄（規格：tests/x-app.*）。
   用法：樣式一律寫 var(--safe-b,env(safe-area-inset-bottom,0px))，不直接寫 env(safe-area-inset-bottom)；程式要算底部時用 window.SAFE_B（X 裡是 150，其他地方是 0）。 */
window.SAFE_B = /TwitterAndroid|Twitter for i/.test(navigator.userAgent) ? 150 : 0;
if (window.SAFE_B) { document.documentElement.classList.add('in-x'); document.documentElement.style.setProperty('--safe-b', '150px'); }
