import { useMemo, useState } from 'react';
import { Glosa } from '../Glosario';
import { Icon } from '../Icon';
import type { Ejercicio, Pregunta, RetoWic } from '../../types';
import { PreguntaVista } from '../examen/Preguntas';
import { aciertaTeoria, corregirCampo, textoCorrecta, type PreguntaOrden, type RespuestaTeoria } from '../../lib/examen';
import { URL_DEMO } from './DemoReal';
import '../../pages/examen-espacio.css';
import { conIni } from '../../lib/texto';
import { barajar, barajarDistinto } from './util';
import './comprueba.css';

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
      {ordenar && <Ordenar datos={ordenar} t={t} />}
      {reto && <Reto reto={reto} t={t} />}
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
                    <b>No es correcta.</b> {t(q.explicacion)}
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

/** «Ordenar», la misma dinámica del examen final (reutiliza su vista). */
function Ordenar({ datos, t }: { datos: { pregunta: string; pasos: string[]; explicacion: string }; t: (x: string) => string }) {
  const [intento, setIntento] = useState(0);
  const q = useMemo<PreguntaOrden>(() => {
    const items = barajarDistinto(datos.pasos.map(t));
    return { tipo: 'orden', origen: 'concepto', pregunta: t(datos.pregunta), explicacion: t(datos.explicacion), items, solucion: datos.pasos.map((p) => items.indexOf(t(p))) };
  }, [datos, intento]); // eslint-disable-line react-hooks/exhaustive-deps
  const [resp, setResp] = useState<RespuestaTeoria | undefined>(undefined);
  const [corregido, setCorregido] = useState(false);
  const completo = Array.isArray(resp) && resp.length === q.items.length;
  const ok = corregido && aciertaTeoria(q, resp);
  return (
    <div className="cmp-orden">
      <h3 className="cmp-h">Ordena los pasos</h3>
      <p className="cmp-pista">
        <Glosa>{q.pregunta}</Glosa> Toca los pasos en orden; arrastra por el asa para cambiarlos.
      </p>
      <div className={corregido ? 'cmp-bloqueado' : undefined} aria-disabled={corregido}>
        <PreguntaVista key={intento} q={q} resp={resp} onResp={(r) => !corregido && setResp(r ?? undefined)} />
      </div>
      <div className="pl-btns cmp-btns" aria-live="polite">
        {!corregido ? (
          <button type="button" className="btn arc" onClick={() => setCorregido(true)} disabled={!completo}>
            Comprobar
          </button>
        ) : (
          <>
            <p className={`cmp-res ${ok ? 'bien' : 'mal'}`}>
              <Icon name={ok ? 'check' : 'aviso'} size={18} stroke={2.6} /> {ok ? '¡Orden correcto!' : 'El orden no es este.'}
            </p>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setResp(undefined);
                setCorregido(false);
                setIntento((x) => x + 1);
              }}
            >
              <Icon name="repetir" size={18} /> Volver a intentarlo
            </button>
          </>
        )}
      </div>
      {corregido && (
        <p className="pl-expl">
          {!ok && (
            <>
              <b>Orden correcto:</b> {textoCorrecta(q)}.{' '}
            </>
          )}
          <Glosa>{q.explicacion}</Glosa>
        </p>
      )}
    </div>
  );
}

/**
 * Mini-reto en la Demo real, como la parte práctica del examen: abres una pantalla, buscas y anotas lo que ves.
 * Con valor esperado se corrige igual que en el examen; sin él, el alumno se autoevalúa con la pista. Solo lectura.
 */
function Reto({ reto, t }: { reto: RetoWic; t: (x: string) => string }) {
  const [valores, setValores] = useState<Record<number, string>>({});
  const [vistos, setVistos] = useState<Record<number, boolean>>({});
  const [corregido, setCorregido] = useState(false);
  const verificables = reto.campos.map((c, k) => ({ c, k })).filter(({ c }) => c.esperado !== undefined && c.esperado !== '');
  const veredicto = (k: number) => {
    const c = reto.campos[k];
    return corregirCampo({ id: String(k), etiqueta: c.etiqueta, tipo: c.tipo, esperado: c.esperado, opciones: c.opciones, puntos: 1 }, valores[k]);
  };
  const aciertos = verificables.filter(({ k }) => veredicto(k) === 'ok').length;
  const listo = reto.campos.every((c, k) => (c.esperado !== undefined && c.esperado !== '' ? (valores[k] ?? '').trim() !== '' : vistos[k]));
  return (
    <div className="cmp-reto">
      <h3 className="cmp-h">Reto en la WIC</h3>
      <p className="cmp-pista">
        Como en la parte práctica del examen final: abre la WIC (<a href={URL_DEMO} target="_blank" rel="noopener noreferrer">nextdemo.geasa.eu</a>, base TUTORIAL), busca y anota lo que ves. Solo miras: no guardes nada.
      </p>
      <p className="pl-instr">
        <Glosa>{t(reto.encargo)}</Glosa>
      </p>
      <p className="small">
        <b>Dónde:</b> {t(reto.donde)}
      </p>
      {reto.pasos.length > 0 && (
        <ol className="cmp-reto-pasos">
          {reto.pasos.map((p, i) => (
            <li key={i}>
              <Glosa>{t(p)}</Glosa>
            </li>
          ))}
        </ol>
      )}
      <div className="cmp-reto-campos">
        {reto.campos.map((c, k) => {
          const auto = c.esperado === undefined || c.esperado === '';
          const v = corregido && !auto ? veredicto(k) : null;
          const id = `reto-${k}-${c.etiqueta.length}`;
          return (
            <div key={k} className={`cmp-reto-campo${v ? (v === 'ok' ? ' bien' : ' mal') : ''}`}>
              <label htmlFor={id} className="cmp-reto-etq">
                {k + 1}. {t(c.etiqueta)}
              </label>
              {auto ? (
                <>
                  <input id={id} className="cmp-reto-input" type="text" value={valores[k] ?? ''} placeholder="Lo que ves en pantalla" onChange={(e) => setValores({ ...valores, [k]: e.target.value })} />
                  <p className="small">
                    <b>Sin corrección automática:</b> el valor depende de la demo. <Glosa>{t(c.pista)}</Glosa>
                  </p>
                  <label className="cmp-reto-visto">
                    <input type="checkbox" checked={!!vistos[k]} onChange={(e) => setVistos({ ...vistos, [k]: e.target.checked })} /> Lo he encontrado en la WIC
                  </label>
                </>
              ) : c.tipo === 'opcion' ? (
                <select id={id} className="cmp-reto-input" value={valores[k] ?? ''} disabled={corregido} onChange={(e) => setValores({ ...valores, [k]: e.target.value })}>
                  <option value="">Elige…</option>
                  {(c.opciones ?? []).map((o) => (
                    <option key={o} value={o}>
                      {t(o)}
                    </option>
                  ))}
                </select>
              ) : (
                <input id={id} className="cmp-reto-input" type="text" inputMode={c.tipo === 'texto' ? 'text' : 'decimal'} value={valores[k] ?? ''} placeholder={c.placeholder ?? ''} disabled={corregido} onChange={(e) => setValores({ ...valores, [k]: e.target.value })} />
              )}
              {v && (
                <p className="small" aria-live="polite">
                  <b>{v === 'ok' ? 'Correcto.' : `No es correcto: es ${typeof c.esperado === 'number' ? c.esperado.toLocaleString('es-ES', { minimumFractionDigits: 2 }) : t(String(c.esperado))}.`}</b> <Glosa>{t(c.pista)}</Glosa>
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="pl-btns cmp-btns" aria-live="polite">
        {!corregido ? (
          <button type="button" className="btn arc" onClick={() => setCorregido(true)} disabled={!listo}>
            Comprobar
          </button>
        ) : (
          <>
            <p className={`cmp-res ${aciertos === verificables.length ? 'bien' : 'mal'}`}>
              <Icon name={aciertos === verificables.length ? 'check' : 'aviso'} size={18} stroke={2.6} />{' '}
              {verificables.length ? `${aciertos} de ${verificables.length} datos bien anotados.` : 'Reto hecho.'}
            </p>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setValores({});
                setVistos({});
                setCorregido(false);
              }}
            >
              <Icon name="repetir" size={18} /> Volver a intentarlo
            </button>
          </>
        )}
      </div>
    </div>
  );
}
