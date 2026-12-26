// Solo para llamadas internas. El servidor debe construir actor y consultar
// la invitación y el mandato en fuentes confiables, nunca desde el formulario.
export function corroborate({actor,request,claim,mandate,now,decision}){
 if(!actor?.id||actor.id!==request?.forUser||!request?.id||request.used||!(request.expires>now))
  throw Error('Invitación no disponible')
 if(!claim?.id||claim.id!==request.claim||claim.version!==request.version||
   !['activity','attendance','contribution'].includes(claim.kind)||claim.kind!==request.kind)
  throw Error('La afirmación cambió')
 if(!['confirm','correct','decline'].includes(decision))throw Error('Respuesta inválida')
 if(request.organization){
  if(!mandate?.approved||mandate.revoked||mandate.user!==actor.id||
    mandate.organization!==request.organization||!mandate.scopes?.includes(claim.kind)||
    !(mandate.from<=now&&mandate.until>now))
   throw Error('Sin atribuciones institucionales vigentes')
 }
 return {request:request.id,claim:claim.id,version:claim.version,kind:claim.kind,
  actor:actor.id,organization:request.organization||null,decision,at:now}
}
