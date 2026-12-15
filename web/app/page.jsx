export default function Home() {
 return <>
  <header><a className="brand" href="/">IINICIA</a><nav><a href="#oferta">Oferta académica</a><a href="#campus">Mi Campus</a></nav></header>
  <main>
   <section className="hero"><div><p className="label">Instituto de Innovación y Ciencias Aplicadas</p><h1>Tu educación comienza hoy.</h1><p>Conoce la oferta de IINICIA y estudia desde donde estés.</p><a className="button" href="#oferta">Explorar oferta</a></div></section>
   <section id="oferta"><h2>Oferta académica</h2><div className="grid">{['Cursos','Certificaciones','Diplomados'].map(title => <article key={title}><h3>{title}</h3></article>)}</div></section>
   <section id="campus"><h2>Mi Campus</h2><p>Accede a tus cursos y actividades desde el aula virtual.</p></section>
  </main>
 </>;
}
