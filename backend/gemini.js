const ENDPOINT='https://generativelanguage.googleapis.com/v1beta/models/';
class GeminiError extends Error{constructor(code){super('Gemini '+code);this.code=code;}}
function createGemini({apiKey,model='gemini-3.5-flash-lite',fetchImpl=fetch}){
 if(!/^[a-zA-Z0-9._-]{1,100}$/.test(model))throw new GeminiError('CONFIG');
 return async function generate(body,signal){
  let response;
  try{response=await fetchImpl(ENDPOINT+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':apiKey},body:JSON.stringify(body),signal:AbortSignal.any([signal,AbortSignal.timeout(20000)].filter(Boolean))});}
  catch(e){if(signal?.aborted)throw e;throw new GeminiError(e.name==='TimeoutError'?'TIMEOUT':'NETWORK');}
  if(!response.ok)throw new GeminiError(response.status===429?'QUOTA':response.status===401||response.status===403?'KEY':response.status===404?'MODEL':'UPSTREAM');
  let value;try{const raw=await response.text();if(raw.length>1000000)throw new Error('Too large');value=JSON.parse(raw);}catch{throw new GeminiError('RESPONSE');}
  const candidate=value.candidates?.[0];if(!candidate?.content?.parts||candidate.finishReason&&candidate.finishReason!=='STOP')throw new GeminiError(candidate?.finishReason==='MAX_TOKENS'?'LENGTH':'RESPONSE');
  return candidate.content;
 };
}
module.exports={createGemini,GeminiError};
