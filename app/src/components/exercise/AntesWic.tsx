import { Link } from 'react-router-dom';
import { useProgreso } from '../../lib/progress';
import './wic.css';

const URL_WIC = 'https://nextdemo.geasa.eu';
/** Bloque donde vive la explicación completa (primer uso de la demo en el curso) */
export const BLOQUE_WIC = 'fundamentos-navegar';
export const ENLACE_WIC = `/ejercicio/${BLOQUE_WIC}?tab=demo`;

/** Verdadero si el alumno todavía no ha marcado ningún punto de la Demo real */
export function useSinDemo() {
  const p = useProgreso();
  return !Object.values(p.ejercicios).some((e) => (e?.demo?.length ?? 0) > 0);
}

/** Explicación completa de la WIC (base TUTORIAL de la demo) antes de usarla */
export function AntesDeEntrarWic({ ini, abierto }: { ini: string; abierto: boolean }) {
  const i = ini || 'CL';
  return (
    <details className="wic-antes" id="antes-wic" open={abierto}>
      <summary>
        <strong>Antes de entrar en la WIC</strong>
        <span className="muted"> · qué es, cómo entrar, cómo moverte y qué no tocar</span>
      </summary>

      <h3>Qué es la WIC</h3>
      <ul>
        <li>
          «La WIC» es el nombre corto de la demo de Deister: la base <b>BBDD TUTORIAL</b> de <a href={URL_WIC} target="_blank" rel="noopener noreferrer">nextdemo.geasa.eu</a>. Es el ERP de verdad, no el ERP de práctica de esta plataforma.
        </li>
        <li>Sus datos son de prueba: empresas, terceros y NIF inventados. Nada de lo que hagas afecta a un cliente.</li>
        <li>Es <b>compartida</b>: entran todos los alumnos y más gente. Lo que grabas lo ven los demás, y lo que graban ellos lo ves tú.</li>
      </ul>

      <h3>Cómo entrar</h3>
      <ol>
        <li>
          Abre <a href={URL_WIC} target="_blank" rel="noopener noreferrer">nextdemo.geasa.eu</a> en otra pestaña o con «abrir la demo al lado».
        </li>
        <li>Escribe tú el usuario y la contraseña que te dé tu tutor. No los pegues en esta plataforma ni los compartas.</li>
        <li>Comprueba la barra verde de arriba: junto a «Manager» debe poner «BBDD TUTORIAL». Si pone otra base, no sigas y pregunta a tu tutor.</li>
      </ol>

      <h3>Cómo moverte</h3>
      <ul>
        <li><b>Menú:</b> el botón de la esquina superior izquierda abre el árbol. Las rutas del curso, como «Finanzas › Maestros › Parametrización › Empresas», se leen de izquierda a derecha.</li>
        <li><b>Buscar una pantalla:</b> pulsa «Buscar» o Ctrl + K (⌘ + K en Mac), escribe una o dos palabras y abre con Intro.</li>
        <li><b>Rejilla:</b> cada pantalla se abre en una lista. El número azul de la izquierda abre el registro. Arriba tienes «Todos», «Ordenar» y «Filtros».</li>
        <li><b>Buscar un registro:</b> pulsa la lupa, rellena solo lo que sepas (por ejemplo tu código) y pulsa «Ejecutar consulta».</li>
        <li><b>Ficha:</b> los datos van en pestañas. El disquete guarda; si no lo pulsas, el cambio se pierde.</li>
        <li><b>Volver a la lista:</b> no hay botón «Volver» ni «Cerrar». Pulsa el título de la pantalla en la miga de pan, arriba a la izquierda (por ejemplo «MAESTRO DE ARTÍCULOS»), y vuelves a la lista.</li>
        <li><b>Iconos de la barra:</b> pasa el ratón por encima (o mantén el dedo en móvil) para ver su nombre. «Recargar» vuelve a leer los datos; «Página anterior» y «Página siguiente» pasan al registro anterior o siguiente; en la lista, la lupa «Enseñar filtros» abre la búsqueda.</li>
        <li><b>Cuidado con la casilla de la fila:</b> no la marques sin querer. Si la marcas, aparece el botón «Validar»: no lo pulses.</li>
      </ul>
      <p className="small muted">
        Todo esto lo practicas paso a paso en el bloque <Link to={`/ejercicio/${BLOQUE_WIC}`}>«Moverse por el ERP»</Link>.
      </p>

      <h3>Qué empresa y qué códigos usar</h3>
      <ul>
        <li>Las operaciones del curso se graban en la empresa <b>0 «Deister Software»</b>, porque es la que tiene la configuración que necesitan los documentos.</li>
        <li>Tu empresa <b>S{i}</b> la creas en Maestros y solo sirve para practicar su alta, sus saldos iniciales y su cierre.</li>
        <li>
          Tus iniciales son <b>{i}</b>: siempre 2 letras. Van en todos los códigos que creas, por ejemplo <code>T{i}</code> (tu proveedor) o <code>C{i}</code> (tu cliente). Así tus datos no se mezclan con los de otros.
        </li>
        <li>Un código, una cosa. Si un bloque te pide algo que ya creaste, reutilízalo: no crees otro.</li>
        <li>Antes de crear, busca tu código con la lupa. Si ya existe, es tuyo de un bloque anterior.</li>
      </ul>

      <h3>Qué no tocar</h3>
      <ul>
        <li>No cambies ni borres registros que no lleven tus iniciales: son de la demo o de otros alumnos. Ábrelos solo para mirar.</li>
        <li>No modifiques las fichas de las empresas 0 y DIS ni su configuración: las usa todo el mundo.</li>
        <li>No escribas datos reales: ni personas, ni NIF, ni cuentas bancarias de verdad. Usa los datos de prueba de cada bloque.</li>
        <li>Si te equivocas, corrige solo lo tuyo. Si dudas, pregunta antes de pulsar.</li>
      </ul>
    </details>
  );
}

/** Recordatorio corto para la portada de cada módulo y el examen */
export function RecordatorioWic({ ini }: { ini?: string }) {
  const p = useProgreso();
  const i = ini || p.alumno.ini || 'CL';
  return (
    <div className="wic-recuerda">
      <p>
        <strong>Demo real = la WIC, el ERP de verdad de Deister</strong> (base «BBDD TUTORIAL», compartida y con datos de prueba). Entra con el usuario de tu tutor, trabaja en la empresa 0 y pon tus iniciales <b>{i}</b> en cada código.
      </p>
      <p>
        No toques lo que no lleve tus iniciales. En los «Retos en la WIC» a veces solo miras datos de otras empresas de la demo (DIS, DC…): no grabes nada en ellas.{' '}
        <Link to={ENLACE_WIC}>Repasa «Antes de entrar en la WIC»</Link>
      </p>
    </div>
  );
}
