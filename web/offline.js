// Keep installation independent from game boot and never interrupt a run to update.
const mount = document.getElementById('install-mount');
const appShell = location.hostname === 'appassets.androidplatform.net';
const standalone = matchMedia('(display-mode: standalone)').matches ||
  matchMedia('(display-mode: fullscreen)').matches || navigator.standalone;
const inHangar = () => document.getElementById('menu-screen')?.classList.contains('show');
let prompt, registration, applying, ready = false, restart = false;

function render() {
  if (!mount || appShell) return;
  mount.replaceChildren();
  const update = !!(registration?.active && registration.waiting) || restart;
  const install = !!prompt && !standalone;
  if (!update && !install) {
    if (ready) {
      const status = document.createElement('span');
      status.setAttribute('role','status');
      status.textContent = 'Ready offline';
      status.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
      mount.title = status.textContent;
      mount.append(status);
    }
    return;
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.disabled = !!applying;
  button.textContent = update ? 'Update' : 'Install';
  button.title = update ? 'Restart with the downloaded update' :
    (ready ? 'Install DEADZONE • Ready offline' : 'Install DEADZONE');
  button.style.cssText = 'cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;font:700 clamp(10px,1.7vw,12px)/1 system-ui;letter-spacing:.045em;text-transform:uppercase;color:#ff956b;border:1px solid #ff65297a;border-radius:4px;background:#121718e6;padding:0 clamp(6px,1.3vw,11px);height:30px;min-width:0';
  button.onclick = async () => {
    if (update) {
      if (applying || !inHangar()) return;
      const next = registration?.waiting;
      if (!next) {
        if (restart) location.reload();
        return;
      }
      if (next.state !== 'installed') return;
      applying = next;
      button.disabled = true;
      next.postMessage('activate-update');
    } else if (prompt) {
      const action = prompt;
      prompt = null;
      render();
      try { await action.prompt(); await action.userChoice; } catch {}
    }
  };
  mount.append(button);
}

if (!appShell && isSecureContext && 'serviceWorker' in navigator) {
  window.addEventListener('beforeinstallprompt', event => {
    if (!mount) return;
    event.preventDefault();
    prompt = event;
    render();
  });
  window.addEventListener('appinstalled', () => { prompt = null; render(); });
  let controller = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const next = navigator.serviceWorker.controller;
    if (controller === next) return;
    // Another tab can activate an update, or the player can deploy while it activates.
    // Keep a manual restart available in either case. First installation needs none.
    restart = !!controller && !!next;
    controller = next;
    const requested = next && applying === next;
    applying = null;
    if (requested && inHangar()) location.reload();
    else render();
  });
  navigator.serviceWorker.register(new URL('sw.js', import.meta.url), { updateViaCache: 'none' })
    .then(reg => {
      if(!reg)return;
      registration = reg;
      const changed = () => {
        if (applying?.state === 'redundant') applying = null;
        render();
      };
      const observe = () => {
        reg.installing?.addEventListener('statechange', changed);
      };
      reg.addEventListener('updatefound', observe);
      observe();
      if (reg.waiting) {
        reg.waiting.addEventListener('statechange', changed);
        render();
      }
      return navigator.serviceWorker.ready;
    }).then(reg => { if(reg){ready = true; render()} })
    .catch(err => console.warn('Offline storage unavailable. Continuing online.', err));
}
