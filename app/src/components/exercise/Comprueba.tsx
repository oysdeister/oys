import { lazy, Suspense, useMemo, useState } from 'react';
import { Glosa } from '../Glosario';
import { Icon } from '../Icon';
import type { Ejercicio, Pregunta } from '../../types';
import { conIni, sinMarcas } from '../../lib/texto';
import { barajar, barajarDistinto } from './util';
import './comprueba.css';

// Ordenar y Reto usan código del examen: se cargan solo cuando el Concepto los trae.
const Ordenar = lazy(() => import('./ComprobaExamen').then((m) => ({ default: m.Ordenar })));
const Reto = lazy(() => import('./ComprobaExamen').then((m) => ({ default: m.Reto })));

const LETRAS = 'ABCDEFGH';

/**
 * «Comprueba lo que has entendido», al final del Concepto: unir términos con definiciones y un test corto.
 * Es repaso: no guarda nota ni bloquea el avance. Sin datos no pinta nada.
 */
export function Comprueba({ ej, ini }: { ej: Ejercicio; ini: string }) {
  const a = ej.actividadesConcepto;
  // Memorizados: si no, cada render daría un array nuevo y las listas se volverían a barajar.
  const pares = useMemo(() => (a?.relacionar ?? []).filter((p) => p.termino && p.definicion), [a]);
  const preguntas = useMemo(() => (a?.preguntas ?? []).filter((q) => q.opciones?.length > 1), [a]);
  const ordenar = a?.ordenar && a.ordenar.pasos?.length > 1 ? a.ordenar : null;
  const reto = a?.retoWic && a.retoWic.campos?.length ? a.retoWic : null;
  if (!pares.length && !preguntas.length && !ordenar && !reto) return null;
  const t = (x: string) => conIni(x, ini);
  return (
    <section className="doc-sec cmp" aria-labelledby={`cmp-${ej.id}`}>
      <header className="doc-sec-cab">
        <p className="doc-sec-n">Repaso, no cuenta para la nota</p>
        <h2 id={`cmp-${ej.id}`}>Comprueba lo que has entendido</h2>
      </header>
      {pares.length > 1 && <Relacionar pares={pares} t={t} />}
      {preguntas.length > 0 && <TestCorto preguntas={preguntas} t={t} />}
      {(ordenar || reto) && (
        <Suspense fallback={<p className="cmp-cargando" aria-busy="true">Cargando actividad…</p>}>
          {ordenar && <Ordenar datos={ordenar} t={t} />}
          {reto && <Reto reto={reto} t={t} />}
        </Suspense>
      )}
    </section>
  );
}

function Relacionar({ pares, t }: { pares: { termino: string; definicion: string }[]; t: (x: string) => string }) {
  const [intento, setIntento] = useState(0);
  // Orden barajado de las definiciones (distinto del de los términos), nuevo en cada intento.
  const orden = useMemo(() => barajarDistinto(pares.map((_, k) => k)), [pares, intento]); // eslint-disable-line react-hooks/exhaustive-deps
  /** término → definición elegida */
  const [unidos, setUnidos] = useState<Record<number, number>>({});
  const [term, setTerm] = useState<number | null>(null);
  const [corregido, setCorregido] = useState(false);
  const usada = (d: number) => Object.values(unidos).includes(d);
  const completos = Object.keys(unidos).length === pares.length;
  const aciertos = pares.filter((_, k) => unidos[k] === k).length;

  const elegirTermino = (k: number) => {
    if (corregido) return;
    if (unidos[k] !== undefined) {
      // Volver a pulsar un término unido lo suelta.
      const n = { ...unidos };
      delete n[k];
      setUnidos(n);
    }
    setTerm(term === k ? null : k);
  };
  const elegirDef = (d: number) => {
    if (corregido || term === null) return;
    const n = { ...unidos };
    for (const k of Object.keys(n)) if (n[+k] === d) delete n[+k];
    n[term] = d;
    setUnidos(n);
    setTerm(null);
  };
  const reintentar = () => {
    setUnidos({});
    setTerm(null);
    setCorregido(false);
    setIntento((x) => x + 1);
  };
  const letraDe = (d: number) => LETRAS[orden.indexOf(d)] ?? '?';

  return (
    <div className="cmp-rel">
      <h3 className="cmp-h">Une cada término con su definición</h3>
      <p className="cmp-pista">Pulsa un término y después la definición que le corresponde. Pulsa otra vez un término para soltarlo.</p>
      <div className="cmp-cols">
        <ol className="cmp-lista" aria-label="Términos">
          {pares.map((p, k) => {
            const d = unidos[k];
            const est = corregido ? (d === k ? ' bien' : ' mal') : '';
            return (
              <li key={k}>
                <button
                  type="button"
                  className={`cmp-item cmp-term${term === k ? ' on' : ''}${d !== undefined ? ' unido' : ''}${est}`}
                  aria-pressed={term === k}
                  onClick={() => elegirTermino(k)}
                  disabled={corregido}
                >
                  <span className="cmp-txt">{t(p.termino)}</span>
                  <span className="cmp-chip" aria-hidden="true">
                    {d !== undefined ? letraDe(d) : '·'}
                  </span>
                  <span className="sr-only">{d !== undefined ? `, unido con la definición ${letraDe(d)}` : ', sin unir'}{est === ' bien' ? ', correcto' : est === ' mal' ? ', incorrecto' : ''}</span>
                </button>
                {corregido && d !== k && (
                  <p className="cmp-sol">
                    Era la <b>{letraDe(k)}</b>.
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <ol className="cmp-lista cmp-defs" aria-label="Definiciones">
          {orden.map((d, n) => (
            <li key={d}>
              <button
                type="button"
                className={`cmp-item cmp-def${usada(d) ? ' unido' : ''}`}
                onClick={() => elegirDef(d)}
                disabled={corregido || term === null}
                aria-label={`Definición ${LETRAS[n]}: ${t(pares[d].definicion)}`}
              >
                <span className="cmp-chip" aria-hidden="true">{LETRAS[n]}</span>
                <span className="cmp-txt">{t(pares[d].definicion)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="pl-btns cmp-btns" aria-live="polite">
        {!corregido ? (
          <button type="button" className="btn arc" onClick={() => setCorregido(true)} disabled={!completos}>
            Comprobar
          </button>
        ) : (
          <>
            <p className={`cmp-res ${aciertos === pares.length ? 'bien' : 'mal'}`}>
              <Icon name={aciertos === pares.length ? 'check' : 'aviso'} size={18} stroke={2.6} />{' '}
              {aciertos === pares.length ? '¡Todo bien unido!' : `${aciertos} de ${pares.length} bien unidos.`}
            </p>
            <button type="button" className="btn ghost" onClick={reintentar}>
              <Icon name="repetir" size={18} /> Volver a intentarlo
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function TestCorto({ preguntas, t }: { preguntas: Pregunta[]; t: (x: string) => string }) {
  const [intento, setIntento] = useState(0);
  const ordenes = useMemo(() => preguntas.map((q) => barajar(q.opciones.map((_, k) => k))), [preguntas, intento]); // eslint-disable-line react-hooks/exhaustive-deps
  const [elegidas, setElegidas] = useState<Record<number, number>>({});
  const hechas = Object.keys(elegidas).length;
  const aciertos = preguntas.filter((q, i) => elegidas[i] === q.correcta).length;
  return (
    <div className="cmp-test">
      <h3 className="cmp-h">Test rápido</h3>
      {preguntas.map((q, i) => {
        const el = elegidas[i];
        const acerto = el === q.correcta;
        return (
          <div className="qz cmp-q" key={`${intento}-${i}`}>
            <p className="pl-instr qz-instr">
              <b>{i + 1}.</b> <Glosa>{t(q.pregunta)}</Glosa>
            </p>
            <div className="qz-opcs" role="group" aria-label={`Respuestas a la pregunta ${i + 1}`}>
              {ordenes[i].map((k, n) => {
                const estado = el === undefined ? '' : k === q.correcta ? ' bien' : k === el ? ' mal' : ' apagada';
                return (
                  <button
                    key={k}
                    type="button"
                    className={`qz-opc${estado}`}
                    aria-pressed={el === k}
                    disabled={el !== undefined}
                    onClick={() => setElegidas((e) => ({ ...e, [i]: k }))}
                  >
                    <span className="qz-letra" aria-hidden="true">
                      {estado === ' bien' ? <Icon name="check" size={18} stroke={3} /> : estado === ' mal' ? <Icon name="cerrar" size={18} stroke={3} /> : LETRAS[n]}
                    </span>
                    <span className="qz-opc-txt">{t(q.opciones[k])}</span>
                    <span className="sr-only">{estado === ' bien' ? ' (respuesta correcta)' : estado === ' mal' ? ' (tu respuesta, incorrecta)' : ''}</span>
                  </button>
                );
              })}
            </div>
            {/* La explicación ocupa su sitio desde el principio (invisible) para que, al responder,
                no se desplacen las preguntas de abajo y no se pulse otra opción sin querer. */}
            {el === undefined && (
              <div className="qz-feedback cmp-reserva" aria-hidden="true">
                <span className="qz-feedback-icono">
                  <Icon name="check" size={22} stroke={2.6} />
                </span>
                <div className="qz-feedback-txt">
                  <p className="pl-expl">
                    <b>No es correcta.</b> {sinMarcas(t(q.explicacion))}
                  </p>
                </div>
              </div>
            )}
            {el !== undefined && (
              <div className={`qz-feedback ${acerto ? 'bien' : 'mal'}`}>
                <span className="qz-feedback-icono" aria-hidden="true">
                  <Icon name={acerto ? 'check' : 'aviso'} size={22} stroke={2.6} />
                </span>
                <div className="qz-feedback-txt">
                  <p className="pl-expl" aria-live="polite">
                    <b>{acerto ? 'Correcto.' : 'No es correcta.'}</b> <Glosa>{t(q.explicacion)}</Glosa>
                  </p>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {hechas === preguntas.length && (
        <div className="pl-btns cmp-btns" aria-live="polite">
          <p className={`cmp-res ${aciertos === preguntas.length ? 'bien' : 'mal'}`}>
            {aciertos} de {preguntas.length} correctas.
          </p>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setElegidas({});
              setIntento((x) => x + 1);
            }}
          >
            <Icon name="repetir" size={18} /> Repetir
          </button>
        </div>
      )}
    </div>
  );
}
