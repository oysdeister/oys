export interface Hotspot {
  x: number;
  y: number;
  w: number;
  h: number;
  etiqueta: string;
}

export interface Paso {
  texto: string;
  /** Consigna de «De memoria»: una sola acción (qué pulsar y para qué, con contexto). Si falta, se usa «texto». */
  pregunta?: string;
  detalle?: string;
  imagen?: string;
  hotspot?: Hotspot;
}

export interface Aviso {
  tipo: 'problema' | 'solucion' | 'nota';
  texto: string;
}

export interface Campo {
  campo: string;
  significado: string;
  ejemplo: string;
}

export interface Seccion {
  id: string;
  titulo: string;
  paraQueSirve: string;
  ruta: string[] | null;
  explicacion: string[];
  campos: Campo[];
  pasos: Paso[];
  avisos: Aviso[];
  /** El vídeo de la parte enseña todos sus momentos en lista (parte hecha solo de vídeo, como «Moverte por Axional») */
  videoIndice?: boolean;
}

export interface Pregunta {
  pregunta: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
}

export interface Ejercicio {
  id: string;
  numero: number;
  titulo: string;
  objetivo: string;
  concepto: string;
  duracionMin: number;
  secciones: Seccion[];
  test: Pregunta[];
  checklist: string[];
  problemas: { problema: string; solucion: string }[];
  /** «Qué has aprendido»: 3–5 frases de lo que el alumno ha hecho en el bloque; sale al final del último paso */
  aprendido?: string[];
  /** «Comprueba lo que has entendido»: actividades opcionales al final del Concepto. No cuentan para el avance. */
  actividadesConcepto?: {
    /** Unir cada término con su definición (se barajan las definiciones). */
    relacionar?: { termino: string; definicion: string }[];
    /** Test corto con corrección inmediata. */
    preguntas?: Pregunta[];
    /** Ordenar pasos (dinámica «Ordenar» del examen final). Los pasos van aquí en el orden correcto; se barajan al mostrarlos. */
    ordenar?: { pregunta: string; pasos: string[]; explicacion: string };
    /** Mini-reto en la Demo real (WIC), como la parte práctica del examen: abrir, buscar y anotar. Solo lectura. */
    retoWic?: RetoWic;
  };
}

export interface RetoWic {
  encargo: string;
  /** Ruta de menú o pantalla donde empezar */
  donde: string;
  pasos: string[];
  campos: {
    etiqueta: string;
    /** Con «esperado», se corrige como en el examen; sin él, es autoevaluado y se enseña la pista. */
    tipo: 'texto' | 'importe' | 'cuenta' | 'opcion';
    esperado?: string | number;
    opciones?: string[];
    placeholder?: string;
    /** Dónde mirar: sale al comprobar (o como ayuda en los autoevaluados) */
    pista: string;
  }[];
}

export interface Modulo {
  id: string;
  titulo: string;
  sesion: string;
  resumen: string;
  circuito: string[];
  navegacion?: Seccion[];
  ejercicios: Ejercicio[];
  datosSimulador?: Record<string, unknown>;
}
