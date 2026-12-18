import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import {
  GUIAS,
  cargarGuia,
  conImagenes,
  esSlugPrevia,
  fijarCapituloActivo,
  leidosDe,
  marcarLeido,
  usePrevia,
  type GuiaPreviaDatos,
  type SlugPrevia,
} from '../../lib/previa';
import './previa.css';

/** Guía de la formación previa: página nativa con todo el contenido abierto */
export default function GuiaPrevia() {
  const { guia } = useParams();
  if (!esSlugPrevia(guia)) return <Navigate to="/formacion" replace />;
  return <Guia key={guia} slug={guia} />;
}

function Guia({ slug }: { slug: SlugPrevia }) {
  const [datos, setDatos] = useState<GuiaPreviaDatos | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let vivo = true;
    cargarGuia(slug).then(
      (d) => vivo && setDatos(d),
      () => vivo && setError(true),
    );
    return () => {
      vivo = false;
    };
  }, [slug]);

  if (error)
    return (
      <div className="pv-cargando" role="alert">
        No se ha podido cargar la guía. Recarga la página. <Link to="/formacion">Volver a la formación previa</Link>
      </div>
    );
  if (!datos)
    return (
      <div className="pv-cargando" role="status">
        Cargando la guía…
      </div>
    );
  return <Contenido datos={datos} />;
}

function Contenido({ datos }: { datos: GuiaPreviaDatos }) {
  const slug = datos.slug;
  const info = GUIAS[slug];
  const e = usePrevia();
  const leidos = e.leidos[slug];
  const nLeidos = leidosDe(e, slug);
  const total = info.capitulos.length;
  const loc = useLocation();
  const setActivo = fijarCapituloActivo;
  const raiz = useRef<HTMLDivElement>(null);
  const idDe = (c: string) => `pv-${slug}-${c}`;

  const capitulos = useMemo(
    () => datos.capitulos.map((c) => ({ ...c, html: conImagenes(c.html), titulo: conImagenes(c.titulo), lead: conImagenes(c.lead) })),
    [datos],
  );

  // Al entrar: arriba del todo, o al capítulo pedido desde la barra lateral (?cap=c3)
  const capPedido = new URLSearchParams(loc.search).get('cap');
  useEffect(() => {
    if (capPedido) irA(capPedido);
    else {
      window.scrollTo(0, 0);
      setActivo(datos.capitulos[0]?.id ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, capPedido, loc.key]);
  useEffect(() => () => setActivo(''), [setActivo]);

  // Capítulo leído al llegar a su final; capítulo activo para el índice
  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const fin = new IntersectionObserver(
      (entradas) => {
        for (const en of entradas) {
          if (!en.isIntersecting) continue;
          const id = (en.target as HTMLElement).dataset.cap;
          if (id) marcarLeido(slug, id);
        }
      },
      { threshold: 0 },
    );
    el.querySelectorAll<HTMLElement>('.pv-fin').forEach((s) => fin.observe(s));
    const act = new IntersectionObserver(
      (entradas) => {
        const vis = entradas.filter((en) => en.isIntersecting);
        if (vis.length) {
          const id = (vis[0].target as HTMLElement).dataset.cap;
          if (id) setActivo(id);
        }
      },
      { rootMargin: '-20% 0px -70% 0px' },
    );
    el.querySelectorAll<HTMLElement>('section.pv-ch').forEach((s) => act.observe(s));
    return () => {
      fin.disconnect();
      act.disconnect();
    };
  }, [slug, capitulos]);

  // Salto a un capítulo: instantáneo y repetido mientras cargan las imágenes de arriba
  // (si no, en móvil se queda al final del capítulo anterior). Se cancela si el alumno
  // toca la pantalla, la rueda o el teclado.
  const irA = (cap: string) => {
    const destino = document.getElementById(idDe(cap));
    if (!destino) return;
    setActivo(cap);
    const colocar = () => destino.scrollIntoView({ behavior: 'auto', block: 'start' });
    let vivo = true;
    const parar = () => {
      vivo = false;
      quitar();
    };
    const evs = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;
    const quitar = () => evs.forEach((n) => window.removeEventListener(n, parar));
    evs.forEach((n) => window.addEventListener(n, parar, { passive: true, once: true }));
    requestAnimationFrame(() => {
      colocar();
      const h2 = destino.querySelector('h2');
      if (h2) {
        h2.setAttribute('tabindex', '-1');
        h2.focus({ preventScroll: true });
      }
      // Recolocar cuando termine de cargar cada imagen anterior al destino
      const imgs = Array.from(raiz.current?.querySelectorAll('img') ?? []).filter(
        (im) => !im.complete && im.compareDocumentPosition(destino) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
      imgs.forEach((im) => {
        im.loading = 'eager';
        im.addEventListener('load', () => vivo && colocar(), { once: true });
        im.addEventListener('error', () => vivo && colocar(), { once: true });
      });
    });
    window.setTimeout(parar, 6000);
  };

  // Anclas internas (#c3…): no deben tocar el HashRouter
  const alClic = (ev: MouseEvent<HTMLDivElement>) => {
    const a = (ev.target as HTMLElement).closest('a');
    if (!a) return;
    const href = a.getAttribute('href') ?? '';
    if (href.startsWith('#') && !href.startsWith('#/')) {
      ev.preventDefault();
      irA(href.slice(1));
    }
  };

  return (
    <div className="pv-guia" ref={raiz} onClick={alClic}>
      <div className="pv-main">
        <Link className="pv-volver" to="/formacion">
          ← Formación previa
        </Link>
        <header className="pv-hero">
          <div className="kicker">{datos.kicker}</div>
          <h1>{datos.titulo}</h1>
          {datos.heroHtml.map((p, i) => (
            <p key={i} dangerouslySetInnerHTML={{ __html: p }} />
          ))}
          <p className="pv-hero-meta">
            {total} capítulos · {info.lectura} · {nLeidos} leídos
          </p>
          <div className="pv-avance pv-avance-hero" aria-hidden="true">
            <div className="trk">
              <i style={{ width: `${Math.round((nLeidos / total) * 100)}%` }} />
            </div>
          </div>
          <p className="pv-hero-ayuda">El índice de capítulos está en la barra lateral, bajo «Formación previa».</p>
        </header>

        {capitulos.map((c) => (
          <section className="pv-ch" id={idDe(c.id)} data-cap={c.id} key={c.id} aria-labelledby={`${idDe(c.id)}-t`}>
            <div className="pv-num">
              {c.num}
              {leidos.includes(c.id) && info.capitulos.includes(c.id) && <span className="leido">✓ Leído</span>}
            </div>
            <h2 id={`${idDe(c.id)}-t`} dangerouslySetInnerHTML={{ __html: c.titulo }} />
            {c.lead && <p className="pv-lead" dangerouslySetInnerHTML={{ __html: c.lead }} />}
            <div className="pv-cuerpo" dangerouslySetInnerHTML={{ __html: c.html }} />
            <span className="pv-fin" data-cap={c.id} aria-hidden="true" />
          </section>
        ))}

        <section className="pv-cierre" aria-labelledby={`pv-cierre-${slug}`}>
          <h2 id={`pv-cierre-${slug}`}>Has llegado al final de la guía</h2>
          <p>
            Ahora haz el examen, sin consultar la guía: {info.examen}. Se aprueba con el 70 %. El examen se corrige solo y explica cada respuesta.
          </p>
          <div className="acciones">
            <Link className="pv-btn pri" to={`/formacion/${slug}/examen`}>
              Hacer el examen
            </Link>
            <Link className="pv-btn" to="/formacion">
              Volver a la formación previa
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
