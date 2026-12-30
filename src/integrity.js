// Compatibilidad con ejercicios anteriores a la casilla de simulación.
const practiceTitle=/\b(?:simulaci[oó]n|demo(?!\s+day\b)|ensayo|ejemplo)\b/i
export const simulation=e=>e.simulation===true||practiceTitle.test(e.title)
export const inReview=p=>p?.invite?.decision==='Solicito corrección'
export function requireIssuable(e,p){
 if(simulation(e))throw Error('Las simulaciones no permiten emitir constancias.')
 if(inReview(p))throw Error('Aporte en revisión. Revisa la solicitud antes de volver a emitir.')
}
