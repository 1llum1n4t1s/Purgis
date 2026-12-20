// 拡張機能を入れた Chrome と入れない Chrome でページを開き、読み込みの速さと
// CPU・通信量を比べる。手元のインストール済み Chrome（channel: chrome）を画面なしで使う。
//
// 使い方:
//   bun tools/bench/bench.mjs --ext purgis=dist/build/PurgisLite.chromium \
//       [--ext ubol=<展開した uBO Lite>] [--runs 3] [--sites tools/bench/sites.txt] \
//       [--import <設定名>=<フィルターリストの URL>] [--out dist/bench/<日時>] [--settle 3000] [--timeout 45000]
//
// - 拡張機能なし（none）は常に測る。
// - --import は、その設定の拡張機能にフィルターリストを取り込んで有効にしてから測る（何回でも書ける）。
//   取り込みの所要時間とルール数は標準出力に出す。
// - 1回ごとに、設定ごとの新しいプロファイルでブラウザを起動し、全サイトをキャッシュなしで開く。
//   設定の順番は回ごとにずらし、時間帯による通信の揺れが一方に偏らないようにする。
// - 結果は results.json（1ページ1件の生データ）と summary.md（中央値の表）に書く。

import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/******************************************************************************/

function parseArgs(argv) {
    const out = {
        exts: [],
        imports: [],
        runs: 3,
        sites: 'tools/bench/sites.txt',
        out: '',
        settle: 3000,
        timeout: 45000,
        extSettle: 8000,
    };
    for ( let i = 0; i < argv.length; i++ ) {
        const arg = argv[i];
        const next = ( ) => {
            const value = argv[++i];
            if ( value === undefined ) { throw new Error(`${arg} needs a value`); }
            return value;
        };
        switch ( arg ) {
        case '--ext': {
            const value = next();
            const pos = value.indexOf('=');
            if ( pos <= 0 ) { throw new Error('--ext must be name=path'); }
            out.exts.push({ name: value.slice(0, pos), dir: path.resolve(value.slice(pos + 1)) });
            break;
        }
        case '--import': {
            const value = next();
            const pos = value.indexOf('=');
            if ( pos <= 0 ) { throw new Error('--import must be name=url'); }
            out.imports.push({ name: value.slice(0, pos), url: value.slice(pos + 1) });
            break;
        }
        case '--runs': out.runs = parseInt(next(), 10); break;
        case '--sites': out.sites = next(); break;
        case '--out': out.out = next(); break;
        case '--settle': out.settle = parseInt(next(), 10); break;
        case '--timeout': out.timeout = parseInt(next(), 10); break;
        case '--ext-settle': out.extSettle = parseInt(next(), 10); break;
        default: throw new Error(`unknown argument: ${arg}`);
        }
    }
    if ( out.out === '' ) {
        const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+$/, '');
        out.out = path.join('dist', 'bench', stamp);
    }
    return out;
}

const sleep = ms => new Promise(resolve => { setTimeout(resolve, ms); });

const readSites = file =>
    fs.readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(s => s !== '' && s.startsWith('#') === false);

/******************************************************************************/

// 全プロセスの CPU 時間の合計（秒）。拡張機能の service worker、ネットワーク、GPU を含む。
async function totalCpu(browserSession) {
    const { processInfo } = await browserSession.send('SystemInfo.getProcessInfo');
    let sum = 0;
    for ( const p of processInfo ) { sum += p.cpuTime; }
    return sum;
}

async function launch(config) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'purgis-bench-'));
    const context = await chromium.launchPersistentContext(profile, {
        channel: 'chrome',
        headless: true,
        args: [ '--enable-unsafe-extension-debugging' ],
        ignoreDefaultArgs: [ '--disable-extensions' ],
        viewport: { width: 1280, height: 800 },
    });
    const browserSession = await context.browser().newBrowserCDPSession();
    let extensionId = '';
    if ( config.dir ) {
        const result = await browserSession.send('Extensions.loadUnpacked', { path: config.dir });
        extensionId = result.id;
        const deadline = Date.now() + 15000;
        while ( context.serviceWorkers().some(w => w.url().includes(extensionId)) === false ) {
            if ( Date.now() > deadline ) {
                throw new Error(`${config.name}: service worker did not start`);
            }
            await sleep(250);
        }
    }
    return { context, browserSession, profile, extensionId };
}

async function importLists(session, config, urls) {
    const page = await session.context.newPage();
    await page.goto(`chrome-extension://${session.extensionId}/popup.html`);
    for ( const url of urls ) {
        const t0 = Date.now();
        await page.evaluate(
            u => chrome.runtime.sendMessage({ what: 'importFilterList', url: u }),
            url
        );
        const lists = await page.evaluate(
            ( ) => chrome.runtime.sendMessage({ what: 'getImportedLists' })
        );
        const list = lists.find(a => a.id === url);
        console.log(`  [${config.name}] import ${url}: ${Date.now() - t0} ms, ` +
            `filters=${JSON.stringify(list?.filters)} rules=${JSON.stringify(list?.rules)}`);
    }
    await page.close();
}

async function close(session) {
    await session.context.close();
    fs.rmSync(session.profile, { recursive: true, force: true });
}

// LCP は読み込み前から監視しないと取れないので、ページより先に仕込む。
const lcpInitScript = ( ) => {
    globalThis.__purgisBenchLcp = 0;
    try {
        new PerformanceObserver(list => {
            for ( const entry of list.getEntries() ) {
                globalThis.__purgisBenchLcp = entry.startTime;
            }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
    }
};

async function measurePage(session, url, opts) {
    const { context, browserSession } = session;
    const page = await context.newPage();
    await page.addInitScript(lcpInitScript);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.clearBrowserCache');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Performance.enable');

    let requests = 0;
    let blocked = 0;
    let transferBytes = 0;
    cdp.on('Network.requestWillBeSent', ( ) => { requests += 1; });
    cdp.on('Network.loadingFinished', ev => { transferBytes += ev.encodedDataLength; });
    cdp.on('Network.loadingFailed', ev => {
        if ( /BLOCKED_BY_CLIENT/.test(ev.errorText) ) { blocked += 1; }
    });

    const cpuBefore = await totalCpu(browserSession);
    const record = { url, ok: true };
    try {
        await page.goto(url, { waitUntil: 'load', timeout: opts.timeout });
        await sleep(opts.settle);
    } catch (reason) {
        record.ok = false;
        record.error = String(reason?.message ?? reason).split('\n')[0];
    }
    const cpuAfter = await totalCpu(browserSession);

    try {
        const nav = await page.evaluate(( ) => {
            const entry = performance.getEntriesByType('navigation')[0];
            return {
                dcl: entry?.domContentLoadedEventEnd ?? 0,
                load: entry?.loadEventEnd ?? 0,
                lcp: globalThis.__purgisBenchLcp ?? 0,
            };
        });
        Object.assign(record, nav);
        const { metrics } = await cdp.send('Performance.getMetrics');
        const m = Object.fromEntries(metrics.map(x => [ x.name, x.value ]));
        record.scriptMs = (m.ScriptDuration ?? 0) * 1000;
        record.taskMs = (m.TaskDuration ?? 0) * 1000;
        record.layoutMs = ((m.LayoutDuration ?? 0) + (m.RecalcStyleDuration ?? 0)) * 1000;
        record.heapMB = (m.JSHeapUsedSize ?? 0) / 1048576;
    } catch (reason) {
        record.ok = false;
        record.error ??= String(reason?.message ?? reason).split('\n')[0];
    }
    record.requests = requests;
    record.blocked = blocked;
    record.transferKB = transferBytes / 1024;
    record.cpuMs = (cpuAfter - cpuBefore) * 1000;
    await page.close();
    return record;
}

/******************************************************************************/

const METRICS = [
    [ 'load', '読み込み完了 ms' ],
    [ 'dcl', 'DOMContentLoaded ms' ],
    [ 'lcp', 'LCP ms' ],
    [ 'cpuMs', 'CPU 合計 ms' ],
    [ 'taskMs', 'メインスレッド ms' ],
    [ 'scriptMs', 'スクリプト ms' ],
    [ 'layoutMs', 'レイアウト ms' ],
    [ 'heapMB', 'JS ヒープ MB' ],
    [ 'requests', 'リクエスト数' ],
    [ 'blocked', 'ブロック数' ],
    [ 'transferKB', '転送量 KB' ],
];

const median = values => {
    const sorted = values.filter(v => Number.isFinite(v)).sort((a, b) => a - b);
    if ( sorted.length === 0 ) { return NaN; }
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const fmt = v => {
    if ( Number.isFinite(v) === false ) { return '-'; }
    return Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1);
};

function summarize(results, configs, sites, opts) {
    const ok = results.filter(r => r.ok);
    const lines = [];
    lines.push('# Purgis ベンチ結果', '');
    lines.push(`- 日時: ${new Date().toISOString()}`);
    lines.push(`- 回数: ${opts.runs} 回 × ${sites.length} サイト（キャッシュなし）`);
    lines.push(`- 設定: ${configs.map(c => c.name).join(', ')}`);
    const failed = results.length - ok.length;
    lines.push(`- 失敗: ${failed} 件（集計から除外）`, '');

    // サイトごとの中央値を出し、その中央値を設定ごとにまとめる。
    // サイト間で桁の違う値が混ざっても、1つの重いサイトに引っ張られないため。
    const perSite = new Map();
    for ( const c of configs ) {
        for ( const site of sites ) {
            const rows = ok.filter(r => r.config === c.name && r.url === site);
            const entry = {};
            for ( const [ key ] of METRICS ) {
                entry[key] = median(rows.map(r => r[key]));
            }
            perSite.set(`${c.name}\n${site}`, entry);
        }
    }

    lines.push('## 全体（サイトごとの中央値の中央値）', '');
    lines.push(`| 指標 | ${configs.map(c => c.name).join(' | ')} |`);
    lines.push(`|---|${configs.map(( ) => '---:').join('|')}|`);
    for ( const [ key, label ] of METRICS ) {
        const cells = configs.map(c => {
            const value = median(sites.map(s => perSite.get(`${c.name}\n${s}`)[key]));
            if ( c.name === 'none' ) { return fmt(value); }
            const base = median(sites.map(s => perSite.get(`none\n${s}`)[key]));
            const ratio = Number.isFinite(base) && base > 0 ? ` (${(value / base * 100).toFixed(0)}%)` : '';
            return `${fmt(value)}${ratio}`;
        });
        lines.push(`| ${label} | ${cells.join(' | ')} |`);
    }
    lines.push('', '括弧内は拡張機能なし（none）を 100% とした比。', '');

    for ( const [ key, label ] of [ METRICS[0], METRICS[3], METRICS[9] ] ) {
        lines.push(`## サイト別: ${label}`, '');
        lines.push(`| サイト | ${configs.map(c => c.name).join(' | ')} |`);
        lines.push(`|---|${configs.map(( ) => '---:').join('|')}|`);
        for ( const site of sites ) {
            const cells = configs.map(c => fmt(perSite.get(`${c.name}\n${site}`)[key]));
            lines.push(`| ${site} | ${cells.join(' | ')} |`);
        }
        lines.push('');
    }

    if ( failed !== 0 ) {
        lines.push('## 失敗', '');
        for ( const r of results.filter(r => r.ok === false) ) {
            lines.push(`- run ${r.run} ${r.config} ${r.url}: ${r.error}`);
        }
        lines.push('');
    }
    return lines.join('\n');
}

/******************************************************************************/

const opts = parseArgs(process.argv.slice(2));
const sites = readSites(opts.sites);
const configs = [ { name: 'none', dir: '' }, ...opts.exts ];
for ( const c of opts.exts ) {
    if ( fs.existsSync(path.join(c.dir, 'manifest.json')) === false ) {
        throw new Error(`${c.name}: manifest.json not found in ${c.dir}`);
    }
}
fs.mkdirSync(opts.out, { recursive: true });

const results = [];
for ( let run = 1; run <= opts.runs; run++ ) {
    const shift = (run - 1) % configs.length;
    const order = [ ...configs.slice(shift), ...configs.slice(0, shift) ];
    for ( const config of order ) {
        console.log(`run ${run}/${opts.runs}: ${config.name}`);
        const session = await launch(config);
        try {
            // 拡張機能がルールセットを有効にし終えるまで待つ。
            if ( config.dir ) {
                const urls = opts.imports.filter(a => a.name === config.name).map(a => a.url);
                if ( urls.length ) { await importLists(session, config, urls); }
                await sleep(opts.extSettle);
            }
            for ( const url of sites ) {
                const record = await measurePage(session, url, opts);
                record.run = run;
                record.config = config.name;
                results.push(record);
                const status = record.ok ? `${fmt(record.load)}ms cpu ${fmt(record.cpuMs)}ms blocked ${record.blocked}` : record.error;
                console.log(`  ${url}: ${status}`);
            }
        } finally {
            await close(session);
        }
    }
}

fs.writeFileSync(path.join(opts.out, 'results.json'), `${JSON.stringify(results, null, 2)}\n`);
const summary = summarize(results, configs, sites, opts);
fs.writeFileSync(path.join(opts.out, 'summary.md'), `${summary}\n`);
console.log(`\n${summary}`);
console.log(`\n結果: ${path.resolve(opts.out)}`);
