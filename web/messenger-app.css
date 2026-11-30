/* Kishka Messenger (веб-версія): фіолетова тема, як у застосунку. Без емодзі — лише SVG-значки. */
:root { --p: #7360f2; --p2: #8b7bf7; --pd: #5b49d6; --bg: #f3f1fb; --panel: #ffffff; --line: #e4e0f5; --text: #1f1b33; --muted: #7d779a; --mine: #7360f2; --theirs: #ffffff; --red: #d93a49; --green: #2fae62; --seen: #8b2fe0; color-scheme: light; }
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { height: 100%; margin: 0; background: var(--bg); color: var(--text); font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; }
button { font: inherit; cursor: pointer; }
svg { display: block; fill: currentColor; }
.hidden { display: none !important; }
#root { height: 100%; }

/* ---- вхід ---- */
.auth { min-height: 100%; display: flex; align-items: center; justify-content: center; padding: 20px; }
.auth .card { width: 100%; max-width: 400px; background: var(--panel); border-radius: 20px; padding: 26px 22px; box-shadow: 0 10px 40px rgba(91,73,214,.18); }
.auth .logo { width: 84px; height: 84px; border-radius: 22px; margin: 0 auto 10px; display: block; object-fit: cover; }
.auth h1 { text-align: center; margin: 0 0 4px; font-size: 24px; }
.auth .sub { text-align: center; color: var(--muted); font-size: 14px; margin: 0 0 18px; }
.tabs2 { display: flex; background: var(--bg); border-radius: 12px; padding: 4px; margin-bottom: 14px; }
.tabs2 button { flex: 1; border: 0; background: transparent; padding: 9px; border-radius: 9px; font-weight: 700; color: var(--muted); }
.tabs2 button.on { background: #fff; color: var(--pd); box-shadow: 0 1px 4px rgba(0,0,0,.1); }
.fld { display: block; width: 100%; height: 46px; border: 1.5px solid var(--line); border-radius: 12px; padding: 0 14px; font-size: 16px; margin-top: 10px; outline: none; background: #fff; color: var(--text); }
.fld:focus { border-color: var(--p); }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 20px; border: 0; border-radius: 12px; background: var(--p); color: #fff; font-weight: 800; font-size: 16px; }
.btn.full { width: 100%; margin-top: 16px; }
.btn.ghost { background: transparent; color: var(--pd); border: 1.5px solid var(--line); }
.btn.red { background: var(--red); }
.btn:disabled { opacity: .55; cursor: default; }
.msgline { min-height: 20px; margin-top: 10px; font-size: 14px; color: var(--red); text-align: center; }
.msgline.info { color: var(--muted); }
.langrow { display: flex; gap: 6px; justify-content: center; margin-top: 16px; }
.langrow button { border: 1.5px solid var(--line); background: #fff; color: var(--muted); border-radius: 9px; padding: 5px 11px; font-weight: 700; }
.langrow button.on { background: var(--p); border-color: var(--p); color: #fff; }

/* ---- основний екран ---- */
.app { height: 100%; display: flex; flex-direction: column; }
.main { flex: 1; min-height: 0; display: flex; }
.side { width: 360px; max-width: 100%; display: flex; flex-direction: column; background: var(--panel); border-right: 1px solid var(--line); min-height: 0; }
.pane { flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 0; background: var(--bg); }
.topbar { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: var(--p); color: #fff; min-height: 56px; }
.topbar h2 { margin: 0; font-size: 19px; flex: 1; }
.iconbtn { width: 40px; height: 40px; border: 0; border-radius: 50%; background: transparent; color: inherit; display: inline-flex; align-items: center; justify-content: center; }
.iconbtn:hover { background: rgba(255,255,255,.18); }
.iconbtn svg { width: 24px; height: 24px; }
.list { flex: 1; overflow-y: auto; }
.row { display: flex; align-items: center; gap: 12px; padding: 10px 14px; cursor: pointer; border-bottom: 1px solid var(--line); }
.row:hover { background: #f7f5ff; }
.row.sel { background: #ece8ff; }
.av { width: 48px; height: 48px; border-radius: 50%; background: #e7e3fb; object-fit: cover; flex: none; }
.av.sm { width: 38px; height: 38px; }
.av.lg { width: 96px; height: 96px; }
.row .mid { flex: 1; min-width: 0; }
.row .nm { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.row .sb { color: var(--muted); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.row .sb.typing { color: var(--p); }
.row .meta { text-align: right; font-size: 12px; color: var(--muted); }
.badge { display: inline-block; min-width: 20px; padding: 2px 6px; border-radius: 10px; background: var(--p); color: #fff; font-weight: 700; font-size: 12px; text-align: center; margin-top: 4px; }
.empty { color: var(--muted); text-align: center; padding: 40px 20px; }
.nav { display: flex; background: var(--panel); border-top: 1px solid var(--line); padding-bottom: env(safe-area-inset-bottom, 0px); }
.nav button { flex: 1; border: 0; background: transparent; padding: 8px 2px 6px; color: var(--muted); font-size: 11px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.nav button svg { width: 24px; height: 24px; }
.nav button img { width: 24px; height: 24px; border-radius: 50%; object-fit: cover; filter: grayscale(1); opacity: .7; }
.nav button.on { color: var(--pd); font-weight: 700; }
.nav button.on img { filter: none; opacity: 1; }
.nav .dot { position: relative; }
.nav .dot i { position: absolute; top: -3px; right: -8px; min-width: 16px; height: 16px; border-radius: 8px; background: var(--red); color: #fff; font-style: normal; font-size: 10px; line-height: 16px; padding: 0 4px; }

/* ---- чат ---- */
.chatview { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.chathead { display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--p); color: #fff; min-height: 58px; }
.chathead .who { flex: 1; min-width: 0; cursor: pointer; }
.chathead .who b { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.chathead .who span { font-size: 12px; opacity: .85; }
.msgs { flex: 1; overflow-y: auto; padding: 12px 10px; display: flex; flex-direction: column; gap: 6px; }
.b { max-width: min(78%, 520px); padding: 8px 11px 5px; border-radius: 16px; position: relative; word-wrap: break-word; overflow-wrap: anywhere; white-space: pre-wrap; box-shadow: 0 1px 2px rgba(0,0,0,.08); }
.b.me { align-self: flex-end; background: var(--mine); color: #fff; border-bottom-right-radius: 5px; }
.b.th { align-self: flex-start; background: var(--theirs); border-bottom-left-radius: 5px; }
.b .tm { display: flex; justify-content: flex-end; align-items: center; gap: 4px; font-size: 11px; opacity: .8; margin-top: 2px; }
.b .tm svg { width: 16px; height: 16px; }
.b.me .tm .seen { color: #d9c8ff; }
.b img.pic { display: block; max-width: 100%; max-height: 320px; border-radius: 10px; margin-bottom: 4px; cursor: pointer; }
.b video { display: block; max-width: 100%; max-height: 320px; border-radius: 10px; margin-bottom: 4px; }
.b a.file { display: flex; align-items: center; gap: 8px; color: inherit; text-decoration: underline; word-break: break-all; }
.day { align-self: center; font-size: 12px; color: var(--muted); background: rgba(255,255,255,.7); padding: 3px 12px; border-radius: 10px; }
.sys { align-self: center; font-size: 13px; color: var(--muted); }
.composer { display: flex; align-items: flex-end; gap: 6px; padding: 8px; background: var(--panel); border-top: 1px solid var(--line); padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px)); position: relative; }
.composer textarea { flex: 1; resize: none; border: 1.5px solid var(--line); border-radius: 20px; padding: 10px 14px; font: inherit; max-height: 130px; outline: none; background: #fff; color: var(--text); }
.composer textarea:focus { border-color: var(--p); }
.composer .iconbtn { color: var(--pd); }
.composer .iconbtn:hover { background: #eeeaff; }
.composer .send { background: var(--p); color: #fff; }
.composer .send:hover { background: var(--pd); }
.mention { position: absolute; left: 54px; bottom: 62px; background: #fff; border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 6px 24px rgba(0,0,0,.18); overflow: hidden; min-width: 220px; z-index: 5; }
.mention div { display: flex; align-items: center; gap: 10px; padding: 9px 14px; cursor: pointer; }
.mention div:hover { background: #f1eeff; }
.mention img { width: 28px; height: 28px; border-radius: 50%; }

/* ---- модальні вікна й меню ---- */
.ovl { position: fixed; inset: 0; background: rgba(20,14,50,.5); display: flex; align-items: center; justify-content: center; padding: 18px; z-index: 50; }
.dlg { background: #fff; border-radius: 20px; padding: 22px 20px 16px; width: 100%; max-width: 360px; box-shadow: 0 16px 50px rgba(0,0,0,.3); }
.dlg h3 { margin: 0 0 8px; }
.dlg p { margin: 0 0 12px; color: var(--muted); }
.dlg .acts { display: flex; gap: 10px; justify-content: flex-end; margin-top: 14px; }
.dlg .acts .btn { height: 42px; }
.ctx { position: fixed; background: #fff; border-radius: 14px; box-shadow: 0 8px 30px rgba(0,0,0,.25); padding: 6px; z-index: 60; min-width: 190px; }
.ctx button { display: flex; width: 100%; gap: 10px; align-items: center; border: 0; background: transparent; padding: 11px 12px; border-radius: 9px; text-align: left; color: var(--text); }
.ctx button:hover { background: #f1eeff; }
.ctx button.red { color: var(--red); }
.ctx svg { width: 20px; height: 20px; }

/* ---- Gemini / ChatGPT / акаунт ---- */
.aitop { display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--p); color: #fff; min-height: 58px; }
.aitop select { background: rgba(255,255,255,.18); color: #fff; border: 1px solid rgba(255,255,255,.4); border-radius: 18px; padding: 7px 12px; max-width: 55%; font: inherit; }
.aitop select option { color: #000; }
.thinking { align-self: flex-start; color: var(--muted); font-size: 14px; display: flex; align-items: center; gap: 8px; padding: 4px 8px; }
.stopbtn { width: 22px; height: 22px; border-radius: 6px; background: var(--red); border: 0; }
.acc { padding: 18px; overflow-y: auto; }
.acc .card { background: #fff; border-radius: 16px; padding: 16px; margin-bottom: 14px; box-shadow: 0 2px 10px rgba(91,73,214,.08); }
.acc .center { text-align: center; }
.acc .idline { color: var(--muted); font-size: 14px; margin-top: 4px; }
.linkbox { display: flex; gap: 8px; align-items: center; margin-top: 10px; }
.linkbox input { flex: 1; height: 42px; border: 1.5px solid var(--line); border-radius: 10px; padding: 0 10px; background: #faf9ff; color: var(--text); }
.bloxcard { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 36px 20px; text-align: center; }
.bloxcard img { width: 120px; height: 120px; border-radius: 28px; }
.toasts { position: fixed; left: 0; right: 0; bottom: 84px; display: flex; justify-content: center; pointer-events: none; z-index: 70; }
.tinfo { background: rgba(35,28,80,.92); color: #fff; padding: 10px 18px; border-radius: 14px; font-size: 14px; }
.banner { background: #fff4d6; color: #6b4a00; text-align: center; padding: 8px 12px; font-size: 13px; }

/* ---- планшет/телефон: один екран за раз ---- */
@media (max-width: 760px) {
    .side { width: 100%; }
    .pane { position: absolute; inset: 0; z-index: 10; display: none; }
    .app.inpane .pane { display: flex; }
    .app.inpane .side { display: none; }
}
