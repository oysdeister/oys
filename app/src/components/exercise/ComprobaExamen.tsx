import { useMemo, useState } from 'react';
import { Glosa } from '../Glosario';
import { Icon } from '../Icon';
import type { RetoWic } from '../../types';
import { PreguntaVista } from '../examen/Preguntas';
import { aciertaTeoria, corregirCampo, textoCorrecta, type PreguntaOrden, type RespuestaTeoria } from '../../lib/examen';
import { URL_DEMO } from './DemoReal';
import '../../pages/examen-espacio.css';
import { barajarDistinto } from './util';
import { num2 } from '../../lib/texto';

/** Actividades de Comprueba que reutilizan código del examen. Se cargan aparte (React.lazy) solo si el Concepto las trae. */
/** «Ordenar», la misma dinámica del examen final (reutiliza su vista). */
export function Ordenar({ datos, t }: { datos: { pregunta: string; pasos: string[]; explicacion: string }; t: (x: string) => string }) {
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
          <>
          <button type="button" className="btn arc" onClick={() => setCorregido(true)} disabled={!completo}>
            Comprobar
          </button>
          {!completo && <p className="muted small">Rellena todas las respuestas para comprobar.</p>}
          </>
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
export function Reto({ reto, t }: { reto: RetoWic; t: (x: string) => string }) {
  const [valores, setValores] = useState<Record<number, string>>({});
  const [vistos, setVistos] = useState<Record<number, boolean>>({});
  const [corregido, setCorregido] = useState(false);
  const verificables = reto.campos.map((c, k) => ({ c, k })).filter(({ c }) => c.esperado !== undefined && c.esperado !== '');
  const veredicto = (k: number) => {
    const c = reto.campos[k];
    // Códigos sin espacios (IBAN, cuentas): la WIC puede mostrarlos agrupados, así que se ignoran los espacios del alumno.
    const sinEspacios = c.tipo === 'texto' && typeof c.esperado === 'string' && !/\s/.test(c.esperado);
    const valor = sinEspacios ? (valores[k] ?? '').replace(/\s+/g, '') : valores[k];
    return corregirCampo({ id: String(k), etiqueta: c.etiqueta, tipo: c.tipo, esperado: c.esperado, opciones: c.opciones, puntos: 1 }, valor);
  };
  const aciertos = verificables.filter(({ k }) => veredicto(k) === 'ok').length;
  const listo = reto.campos.every((c, k) => (c.esperado !== undefined && c.esperado !== '' ? (valores[k] ?? '').trim() !== '' : vistos[k]));
  return (
    <div className="cmp-reto">
      <h3 className="cmp-h">Reto en la WIC</h3>
      <p className="cmp-pista">
        Como en la parte práctica del examen final: abre la WIC (<a href={URL_DEMO} target="_blank" rel="noopener noreferrer">nextdemo.geasa.eu</a>, base TUTORIAL), busca y anota lo que ves. Solo miras: no guardes nada.
      </p>
      <p className="pl-instr cmp-encargo">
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
                  <b>{v === 'ok' ? 'Correcto.' : `No es correcto: es ${typeof c.esperado === 'number' ? num2.format(c.esperado) : t(String(c.esperado))}.`}</b> <Glosa>{t(c.pista)}</Glosa>
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="pl-btns cmp-btns" aria-live="polite">
        {!corregido ? (
          <>
          <button type="button" className="btn arc" onClick={() => setCorregido(true)} disabled={!listo}>
            Comprobar
          </button>
          {!listo && <p className="muted small">Rellena todas las respuestas para comprobar.</p>}
          </>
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
