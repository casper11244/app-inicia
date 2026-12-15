'use client';

import { useEffect, useState } from 'react';
import Campus from './campus';

const programs = [
  ['Cursos', 'Introducción a IINICIA', 'Conoce tu aula virtual, localiza los materiales y da tus primeros pasos en el campus.'],
  ['Certificaciones', 'Acredita tus habilidades', 'Consulta con admisiones las convocatorias y los requisitos para acreditar tus competencias.'],
  ['Diplomados', 'Formación continua', 'Solicita información sobre programas de especialización y próximas inscripciones.'],
];

export default function Home() {
  const [theme, setTheme] = useState('night');
  const [accent, setAccent] = useState('aqua');
  const [glow, setGlow] = useState(true);
  const [program, selectProgram] = useState(0);
  useEffect(() => {
    setTheme(localStorage.getItem('theme') || 'night');
    setAccent(localStorage.getItem('accent') || 'aqua');
    setGlow(localStorage.getItem('glow') !== 'false');
  }, []);
  function save(key, value, update) {
    localStorage.setItem(key, value);
    update(value);
  }

  return <div className="site" data-theme={theme} data-accent={accent} data-glow={glow}>
    <header>
      <a className="brand" href="#inicio"><span aria-hidden="true">∞</span> IINICIA</a>
      <nav><a href="#oferta">Oferta académica</a><a href="#campus">Mi Campus</a></nav>
      <details><summary>Apariencia</summary><div className="settings">
        <label>Tema<select value={theme} onChange={e => save('theme', e.target.value, setTheme)}>
          <option value="night">Nocturno</option><option value="light">Claro</option>
        </select></label>
        <label>Color<select value={accent} onChange={e => save('accent', e.target.value, setAccent)}>
          <option value="aqua">Turquesa</option><option value="violet">Violeta</option><option value="pink">Rosa</option>
        </select></label>
        <label><input type="checkbox" checked={glow} onChange={e => save('glow', e.target.checked, setGlow)} /> Brillo neón</label>
      </div></details>
    </header>
    <main>
      <section className="hero" id="inicio">
        <div className="orbit" aria-hidden="true">{Array.from({length: 34}, (_, i) => <i key={i} style={{'--i': i}} />)}</div>
        <div className="intro"><p className="label">Instituto de Innovación y Ciencias Aplicadas</p>
          <h1>Tu educación<br/>empieza <em>hoy.</em></h1>
          <p>Explora la oferta académica, solicita tu ingreso y accede a tus cursos desde la web o Android.</p>
          <a className="button" href="#campus">Entrar a Mi Campus ↗</a>
        </div>
      </section>
      <section id="oferta">
        <h2>Oferta académica</h2>
        <div className="tabs">{programs.map(([name], i) => <button key={name} aria-pressed={i===program} onClick={()=>selectProgram(i)}>{name}</button>)}</div>
        <article><h3>{programs[program][1]}</h3><p>{programs[program][2]}</p><a href="#campus">Registro y admisiones →</a></article>
      </section>
      <Campus />
    </main>
    <footer>IINICIA · Instituto de Innovación y Ciencias Aplicadas</footer>
  </div>;
}
