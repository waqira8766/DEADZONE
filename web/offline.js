// Keep installation independent from game boot and never interrupt a run to update.
const mount = document.getElementById('install-mount');
const appShell = location.hostname === 'appassets.androidplatform.net';
const standalone = matchMedia('(display-mode: standalone)').matches ||
  matchMedia('(display-mode: fullscreen)').matches || navigator.standalone;
let prompt, pending, ready = false, applying = false;

function render() {
  if (!mount || appShell) return;
  mount.replaceChildren();
  const update = !!pending;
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
  button.textContent = update ? 'Update' : 'Install';
  button.title = update ? 'Restart with the downloaded update' :
    (ready ? 'Install DEADZONE • Ready offline' : 'Install DEADZONE');
  button.style.cssText = 'cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;font:700 clamp(10px,1.7vw,12px)/1 system-ui;letter-spacing:.045em;text-transform:uppercase;color:#ff956b;border:1px solid #ff65297a;border-radius:4px;background:#121718e6;padding:0 clamp(6px,1.3vw,11px);height:30px;min-width:0';
  button.onclick = async () => {
    if (update && pending) {
      applying = true;
      button.disabled = true;
      pending.postMessage('activate-update');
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
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applying) location.reload();
    else { pending = null; render(); }
  });
  navigator.serviceWorker.register(new URL('sw.js', import.meta.url), { updateViaCache: 'none' })
    .then(reg => {
      if(!reg)return;
      const observe = () => {
        const next = reg.installing;
        if (next) next.addEventListener('statechange', () => {
          if (next.state === 'installed' && navigator.serviceWorker.controller) {
            pending = next;
            render();
          }
        });
      };
      reg.addEventListener('updatefound', observe);
      observe();
      if (reg.waiting) { pending = reg.waiting; render(); }
      return navigator.serviceWorker.ready;
    }).then(reg => { if(reg){ready = true; render()} })
    .catch(err => console.warn('Offline storage unavailable. Continuing online.', err));
}
