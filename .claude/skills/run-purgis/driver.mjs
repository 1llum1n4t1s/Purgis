// ビルド済みの Purgis Lite（MV3）を headless の Chrome for Testing へ読み込み、固定ページで広告の遮断を確かめる。
// 使い方（リポジトリ直下。先に tools/make-mv3.sh chromium）:
//   PUPPETEER_FROM=<puppeteer 導入済みフォルダー> bun --no-env-file .claude/skills/run-purgis/driver.mjs [出力先フォルダー]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

// ---- 設定 ----
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const NAME = "purgis";
const EXT_DIR = path.join(REPO, "dist/build/PurgisLite.chromium");
const PAGE_URL = "https://www.example.org/"; // 外部へは通信せず、すべて固定の応答を返す
const AD_SCRIPT = "https://ad.doubleclick.net/ddm/adj/fixture.js";
const APP_SCRIPT = "https://static.example.net/app.js";
const HTML = `<!doctype html><meta charset="utf-8"><title>fixture</title>
<style>body{font:20px sans-serif;margin:40px}.box{width:728px;height:90px;border:2px solid #888;margin:12px 0;padding:8px}</style>
<h1>広告遮断の固定ページ</h1>
<p id="ad-result">広告スクリプト: 読み込まれていない</p><p id="app-result">通常スクリプト: 読み込まれていない</p>
<div class="box adsbygoogle">広告枠 (.adsbygoogle)</div>
<div class="box">本文の枠</div>
<script src="${APP_SCRIPT}"></script><script src="${AD_SCRIPT}"></script>`;

// ---- 代表操作: 広告が遮断される → ポップアップでこのサイトを OFF にすると読み込まれる → ON に戻すと遮断される ----
async function operate({ browser, page, extension, shot, watch, blocked }) {
  const visit = async (label) => {
    blocked.length = 0;
    await page.goto(PAGE_URL, { waitUntil: "load" });
    await new Promise((r) => setTimeout(r, 1000));
    const state = await page.evaluate(() => ({
      ad: document.querySelector("#ad-result").textContent,
      app: document.querySelector("#app-result").textContent,
      adBox: getComputedStyle(document.querySelector(".adsbygoogle")).display,
    }));
    console.log(`${label}: ${state.ad} / ${state.app} / 広告枠 display=${state.adBox} / 失敗=${blocked.join(", ") || "なし"}`);
    if (!state.app.endsWith("読み込んだ")) throw new Error("通常スクリプトが読み込まれていません");
    return state;
  };
  const togglePower = async (expected) => {
    await page.bringToFront();
    await page.triggerExtensionAction(extension);
    const popup = await (await browser.waitForTarget((t) => t.url().endsWith("/popup.html"), { timeout: 10000 })).asPage();
    watch(popup, "popup");
    await popup.waitForSelector("body:not(.loading) #powerSwitch", { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 500));
    await popup.click("#powerSwitch");
    await popup.waitForSelector(`#powerSwitch[aria-pressed="${expected}"]`, { timeout: 5000 });
    await new Promise((r) => setTimeout(r, 1500)); // ルールの更新を待つ
    await popup.screenshot({ path: shot(`popup-${expected === "true" ? "on" : "off"}`) });
    await popup.close();
  };

  await new Promise((r) => setTimeout(r, 3000)); // 初回のルール登録を待つ
  let state = await visit("既定");
  if (!state.ad.endsWith("読み込まれていない") ) throw new Error("広告が遮断されていません");
  await page.screenshot({ path: shot("blocked") });
  await togglePower("false");
  state = await visit("このサイトで OFF");
  if (!state.ad.endsWith("読み込んだ")) throw new Error("OFF でも広告スクリプトが読み込まれません");
  await togglePower("true");
  state = await visit("ON に戻す");
  if (!state.ad.endsWith("読み込まれていない")) throw new Error("ON に戻しても遮断されません");
}

// ---- ここから下は共通 ----
const outDir = path.resolve(process.argv[2] ?? path.join(os.tmpdir(), `run-${NAME}`));
fs.mkdirSync(outDir, { recursive: true });
if (!fs.existsSync(path.join(EXT_DIR, "manifest.json"))) throw new Error("先に bash tools/make-mv3.sh chromium でビルドしてください");
// puppeteer はこのリポジトリの依存に無いので、PUPPETEER_FROM に導入済みフォルダーを指定する
if (!process.env.PUPPETEER_FROM) throw new Error("PUPPETEER_FROM に puppeteer を導入済みのフォルダーを指定してください");
const require = createRequire(path.join(path.resolve(process.env.PUPPETEER_FROM), "package.json"));
const mod = await import(pathToFileURL(require.resolve("puppeteer")).href);
const puppeteer = mod.default ?? mod;

// Windows アカウントのロック防止: 起動前に Local State を書く（省かない）
const profile = fs.mkdtempSync(path.join(outDir, "profile-"));
fs.writeFileSync(path.join(profile, "Local State"), JSON.stringify({
  password_manager: { os_password_blank: false, os_password_last_changed: "9223372036854775000" },
}));

const errors = [];
const watch = (source, label) => {
  source.on("console", (m) => { if (m.type() === "error") errors.push(`[${label}] ${m.text()}`); });
  source.on("pageerror", (e) => errors.push(`[${label}] ${e.message}`));
};

let browser;
try {
  browser = await puppeteer.launch({
    headless: true, pipe: true, enableExtensions: true, userDataDir: profile,
    args: ["--host-resolver-rules=MAP * ~NOTFOUND", "--lang=ja"], // 外部への通信を止める
  });
  console.log(`起動: ${await browser.version()} PID ${browser.process()?.pid}`);
  // Chrome は読み込んだフォルダーに _metadata を書くので、ビルド出力は汚さず写しを読み込む
  const copy = path.join(profile, "unpacked");
  fs.cpSync(EXT_DIR, copy, { recursive: true });
  const installed = await browser.installExtension(copy);
  const id = installed.id ?? installed;
  const extension = (await browser.extensions()).get(id);
  console.log(`読み込み: 拡張 ID ${id} v${extension.version}`);
  const worker = await browser.waitForTarget(
    (t) => t.type() === "service_worker" && t.url().startsWith(`chrome-extension://${id}/`), { timeout: 10000 });
  watch(await worker.worker(), "service_worker");

  const page = await browser.newPage();
  const blocked = [];
  // 遮断した広告の「Failed to load resource」は想定内なので、ページは例外だけを拾う
  page.on("pageerror", (e) => errors.push(`[page] ${e.message}`));
  page.on("requestfailed", (r) => blocked.push(`${new URL(r.url()).hostname} ${r.failure()?.errorText}`));
  await page.setViewport({ width: 900, height: 500 });
  await page.setRequestInterception(true);
  const script = (idName, label) => ({ contentType: "text/javascript; charset=utf-8",
    body: `document.querySelector("#${idName}").textContent = "${label}: 読み込んだ";` });
  page.on("request", (req) => {
    const url = req.url();
    if (url === PAGE_URL) req.respond({ contentType: "text/html; charset=utf-8", body: HTML });
    else if (url === APP_SCRIPT) req.respond(script("app-result", "通常スクリプト"));
    else if (url === AD_SCRIPT) req.respond(script("ad-result", "広告スクリプト"));
    else if (url.startsWith("chrome-extension://")) req.continue();
    else req.respond({ status: 204, body: "" });
  });
  const shot = (label) => {
    const file = path.join(outDir, `${label}.png`);
    console.log(`撮影: ${file}`);
    return file;
  };
  await operate({ browser, page, extension, shot, watch, blocked });
} finally {
  await browser?.close(); // この driver が起動した Chrome だけが終了する
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
if (errors.length) {
  console.error(`コンソールエラー ${errors.length} 件:\n${errors.join("\n")}`);
  process.exit(1);
}
console.log("OK（コンソールエラーなし）");
