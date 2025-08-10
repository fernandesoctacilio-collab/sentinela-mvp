
// EmailJS (opcional) e endpoint do Agente (opcional)
window.SENTINELA_ENV = {
  emailjs: { enabled:false, serviceID:'', templateID:'', publicKey:'' },
  agent:   { enabled:false, url:'', apiKey:'' } // se habilitar, o app fará POST {message, city} e usará a resposta
};
