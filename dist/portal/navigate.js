class PortalMenu extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      :host{display:inline-flex;vertical-align:middle;flex-shrink:0;font:600 14px Inter,sans-serif}
      button{cursor:pointer;background:transparent;border:0;color:#095643;display:grid;place-items:center;min-height:36px;width:36px;border-radius:8px;font-size:25px;padding:0}
      button:hover,a:hover{background:#e8f7ed}
      dialog{border:0;border-radius:20px;box-shadow:0 12px 48px #00231b42;padding:16px;width:min(385px,85vw);max-height:85dvh;color:#0b3229;box-sizing:border-box}
      dialog::backdrop{background:#06251db0}
      div{display:flex;align-items:center;justify-content:space-between;padding:0 6px 12px;font-size:18px}
      a{font-size:15px;color:#0b493a;display:flex;gap:12px;align-items:center;text-decoration:none;padding:13px 10px;border-radius:8px}
      a:after{content:'→';margin-left:auto}
      @media(max-width:480px){button{width:30px}}
      @media print{:host{display:none}}
    </style>
    <button aria-label="Menú · Menua" type="button" aria-haspopup="dialog"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button>
    <dialog aria-label="ArabaLur"><div>ArabaLur <form method="dialog"><button aria-label="Cerrar · Itxi">×</button></form></div><nav></nav></dialog>`;
    const modal = root.querySelector('dialog');
    root.querySelector('button').onclick = () => {
      const eu = document.documentElement.lang === 'eu',
        lang = eu ? 'eu' : 'es';
      const entries = [
        ['inicio', 'Inicio', 'Hasiera'],
        ['proyecto', 'Mi proyecto', 'Nire proiektua'],
        ['asesor', 'Hoja de ruta', 'Ibilbide-orria'],
        ['mercado', 'Suelo privado', 'Lurzoru pribatua'],
        ['espacios', 'Buscar espacios', 'Espazioak bilatu'],
        ['entorno', 'Entorno y Catastro', 'Ingurunea eta katastroa'],
        ['estudio', 'Implantación 3D', '3D kokapena'],
        ['solvencia', 'Evaluar solvencia', 'Kaudimena aztertu'],
        ['comparar', 'Comparar', 'Konparatu'],
        ['territorio', 'Territorio y empleo', 'Lurraldea eta enplegua'],
        ['energia', 'Energía y suministros', 'Energia eta hornidurak'],
        ['costes', 'Presupuesto', 'Aurrekontua'],
        ['bancos', 'Financiación bancaria', 'Banku-finantzaketa'],
        ['ayudas', 'Ayudas e impuestos', 'Laguntzak eta zergak'],
        ['tramites', 'Trámites y plazos', 'Izapideak eta epeak'],
        ['informe', 'Mi informe', 'Nire txostena'],
      ];
      root.querySelector('nav').innerHTML = entries
        .map(
          (e) =>
            `<a href="./?lang=${lang}#${e[0]}${['proyecto', 'asesor', 'entorno'].includes(e[0]) && typeof selected !== 'undefined' && selected?.code ? '/' + encodeURIComponent(selected.code) : ''}">${e[eu ? 2 : 1]}</a>`,
        )
        .join('');
      modal.showModal();
    };
    modal.onclick = (e) => {
      if (e.target === modal) modal.close();
    };
  }
}
customElements.define('portal-menu', PortalMenu);
