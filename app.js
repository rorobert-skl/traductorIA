const WORKER_URL = "https://traductor-gemini.rorobert.workers.dev/"; // <--- PEGA AQUÍ TU URL

const tabTraductor = document.getElementById("tabTraductor");
const tabTutor = document.getElementById("tabTutor");
const controlesTraductor = document.getElementById("controlesTraductor");
const controlesTutor = document.getElementById("controlesTutor");
const vistaTraductor = document.getElementById("vistaTraductor");
const vistaTutor = document.getElementById("vistaTutor");
const btnReiniciarChat = document.getElementById("btnReiniciarChat");
const chatMensajes = document.getElementById("chatMensajes");

const btnIdioma = document.getElementById("btnIdioma");
const btnHablar = document.getElementById("btnHablar");
const btnHablarLargo = document.getElementById("btnHablarLargo");
const inputManual = document.getElementById("inputManual");
const btnTraducirTexto = document.getElementById("btnTraducirTexto");
const etiquetaOrigen = document.getElementById("etiquetaOrigen");
const etiquetaDestino = document.getElementById("etiquetaDestino");
const textoOrigen = document.getElementById("textoOrigen");
const textoDestino = document.getElementById("textoDestino");
const btnRepetir = document.getElementById("btnRepetir");
const btnVelocidad = document.getElementById("btnVelocidad");
const btnTelegram = document.getElementById("btnTelegram");
const contenedorHistorial = document.getElementById("contenedorHistorial");
const listaHistorial = document.getElementById("listaHistorial");

let modoApp = "traductor";
let direccion = "es-en";
let velocidadVoz = 0.95;
let actualOrigen = "";
let actualDestino = "";
let historial = JSON.parse(localStorage.getItem("historial_traductor") || "[]");
let historialChat = [];

tabTraductor.addEventListener("click", () => {
  modoApp = "traductor";
  tabTraductor.classList.add("activo");
  tabTutor.classList.remove("activo");
  controlesTraductor.style.display = "block";
  controlesTutor.style.display = "none";
  vistaTraductor.style.display = "block";
  vistaTutor.style.display = "none";
  reconocimiento.lang = direccion === "es-en" ? "es-MX" : "en-US";
  btnHablar.textContent = "🎤 Frase rápida";
  inputManual.placeholder = "O escribe aquí para traducir...";
});

tabTutor.addEventListener("click", () => {
  modoApp = "tutor";
  tabTutor.classList.add("activo");
  tabTraductor.classList.remove("activo");
  controlesTraductor.style.display = "none";
  controlesTutor.style.display = "block";
  vistaTraductor.style.display = "none";
  vistaTutor.style.display = "block";
  reconocimiento.lang = "en-US";
  btnHablar.textContent = "🎤 Frase rápida en inglés";
  inputManual.placeholder = "Escribe tu respuesta en inglés...";
});

btnReiniciarChat.addEventListener("click", () => {
  historialChat = [];
  chatMensajes.innerHTML = `
    <div class="burbuja-ia">
      <div class="texto-en">Hi! What would you like to talk about today?</div>
      <div class="nota-es">💡 Conversación reiniciada. Responde en inglés.</div>
      <button class="btn-mini" onclick="reproducirVoz('Hi! What would you like to talk about today?', 'en-US')">🔊 Escuchar</button>
    </div>`;
});
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const reconocimiento = new SpeechRecognition();
reconocimiento.lang = "es-MX";
reconocimiento.interimResults = false;

let modoGrabacionLarga = false;
let grabandoActivo = false;
let textoAcumulado = "";

btnHablar.addEventListener("click", () => {
  if (grabandoActivo) return;
  modoGrabacionLarga = false;
  reconocimiento.continuous = false;
  reconocimiento.start();
  btnHablar.textContent = "👂 Escuchando...";
  btnHablar.classList.add("escuchando");
});

btnHablarLargo.addEventListener("click", () => {
  if (!grabandoActivo) {
    modoGrabacionLarga = true;
    grabandoActivo = true;
    textoAcumulado = "";
    reconocimiento.continuous = true;
    reconocimiento.start();
    btnHablarLargo.textContent = "⏹️ Terminar y enviar";
    btnHablarLargo.classList.add("grabando");
  } else {
    grabandoActivo = false;
    reconocimiento.stop();
    btnHablarLargo.textContent = "🎙️ Grabar con pausas (Tocar para enviar)";
    btnHablarLargo.classList.remove("grabando");
  }
});

reconocimiento.onresult = (evento) => {
  if (!modoGrabacionLarga) {
    const frase = evento.results[0][0].transcript;
    despacharEntrada(frase);
  } else {
    for (let i = evento.resultIndex; i < evento.results.length; i++) {
      if (evento.results[i].isFinal) {
        textoAcumulado += evento.results[i][0].transcript + " ";
      }
    }
  }
};

reconocimiento.onend = () => {
  if (!modoGrabacionLarga) {
    btnHablar.textContent = modoApp === "tutor" ? "🎤 Frase rápida en inglés" : "🎤 Frase rápida";
    btnHablar.classList.remove("escuchando");
  } else if (grabandoActivo) {
    reconocimiento.start();
  } else {
    const fraseFinal = textoAcumulado.trim();
    if (fraseFinal) {
      despacharEntrada(fraseFinal);
    }
    textoAcumulado = "";
  }
};

btnTraducirTexto.addEventListener("click", () => {
  const texto = inputManual.value.trim();
  if (texto) {
    despacharEntrada(texto);
    inputManual.value = "";
  }
});

inputManual.addEventListener("keypress", (e) => {
  if (e.key === "Enter") btnTraducirTexto.click();
});

function despacharEntrada(frase) {
  if (modoApp === "tutor") {
    procesarConversacionTutor(frase);
  } else {
    procesarTraduccion(frase);
  }
}
async function procesarConversacionTutor(fraseUsuario) {
  agregarBurbujaUsuario(fraseUsuario);
  const idCargando = agregarBurbujaCargando();

  try {
    const respuesta = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accion: "conversar",
        texto: fraseUsuario,
        historialChat: historialChat.slice(-6)
      })
    });
    const datos = await respuesta.json();
    document.getElementById(idCargando)?.remove();

    if (datos.respuesta) {
      historialChat.push({ rol: "Estudiante", texto: fraseUsuario });
      historialChat.push({ rol: "Tutor", texto: datos.respuesta });

      agregarBurbujaIA(datos.correccion, datos.respuesta);
      reproducirVoz(datos.respuesta, "en-US");
    } else {
      agregarBurbujaIA("Error: " + (datos.detalle || "No se pudo responder."), "Try again, please.");
    }
  } catch (err) {
    document.getElementById(idCargando)?.remove();
    agregarBurbujaIA("Error de conexión: " + err.message, "Please check your connection.");
  }
}

function agregarBurbujaUsuario(texto) {
  const div = document.createElement("div");
  div.className = "burbuja-usuario";
  div.textContent = texto;
  chatMensajes.appendChild(div);
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

function agregarBurbujaCargando() {
  const id = "cargando-" + Date.now();
  const div = document.createElement("div");
  div.id = id;
  div.className = "burbuja-ia";
  div.textContent = "Pensando y analizando tu frase...";
  chatMensajes.appendChild(div);
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  return id;
}

function agregarBurbujaIA(correccion, respuestaEn) {
  const div = document.createElement("div");
  div.className = "burbuja-ia";

  const divNota = document.createElement("div");
  divNota.className = "nota-es";
  divNota.textContent = "💡 " + correccion;

  const divTexto = document.createElement("div");
  divTexto.className = "texto-en";
  divTexto.textContent = respuestaEn;

  const btnAudio = document.createElement("button");
  btnAudio.className = "btn-mini";
  btnAudio.textContent = "🔊 Escuchar";
  btnAudio.onclick = () => reproducirVoz(respuestaEn, "en-US");

  div.appendChild(divNota);
  div.appendChild(divTexto);
  div.appendChild(btnAudio);
  chatMensajes.appendChild(div);
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

async function procesarTraduccion(frase) {
  actualOrigen = frase;
  textoOrigen.textContent = frase;
  textoDestino.textContent = "Traduciendo...";
  ocultarBotones();

  try {
    const respuesta = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto: frase, direccion })
    });
    const datos = await respuesta.json();

    if (datos.traduccion) {
      actualDestino = datos.traduccion;
      textoDestino.textContent = actualDestino;
      mostrarBotones();

      const idiomaVoz = direccion === "es-en" ? "en-US" : "es-MX";
      reproducirVoz(actualDestino, idiomaVoz);
      guardarEnHistorial(actualOrigen, actualDestino, direccion);
    } else {
      textoDestino.textContent = datos.detalle || "Error al traducir.";
    }
  } catch (err) {
    textoDestino.textContent = "Error: " + err.message;
  }
}
btnIdioma.addEventListener("click", () => {
  if (direccion === "es-en") {
    direccion = "en-es";
    reconocimiento.lang = "en-US";
    btnIdioma.textContent = "🇺🇸 Inglés ⇄ 🇪🇸 Español";
    etiquetaOrigen.textContent = "Inglés (origen):";
    etiquetaDestino.textContent = "Español (traducción):";
  } else {
    direccion = "es-en";
    reconocimiento.lang = "es-MX";
    btnIdioma.textContent = "🇪🇸 Español ⇄ 🇺🇸 Inglés";
    etiquetaOrigen.textContent = "Español (origen):";
    etiquetaDestino.textContent = "Inglés (traducción):";
  }
  textoOrigen.textContent = "...";
  textoDestino.textContent = "...";
  ocultarBotones();
});

btnVelocidad.addEventListener("click", () => {
  velocidadVoz = velocidadVoz === 0.95 ? 0.65 : 0.95;
  btnVelocidad.textContent = velocidadVoz === 0.95 ? "🐇 1.0x" : "🐢 0.65x";
  if (actualDestino) {
    reproducirVoz(actualDestino, direccion === "es-en" ? "en-US" : "es-MX");
  }
});

btnRepetir.addEventListener("click", () => {
  if (actualDestino) {
    reproducirVoz(actualDestino, direccion === "es-en" ? "en-US" : "es-MX");
  }
});

btnTelegram.addEventListener("click", () => {
  enviarATelegram(actualOrigen, actualDestino, direccion, btnTelegram);
});

async function enviarATelegram(origen, destino, dir, boton) {
  if (!destino) return;
  const textoOriginal = boton.textContent;
  boton.disabled = true;
  boton.textContent = "⏳...";

  try {
    const respuesta = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accion: "telegram",
        origen,
        destino,
        direccion: dir
      })
    });
    const datos = await respuesta.json();

    if (datos.enviado) {
      boton.textContent = "✅ Enviado";
    } else {
      alert("Error: " + (datos.detalle || "No se pudo enviar"));
      boton.disabled = false;
      boton.textContent = textoOriginal;
    }
  } catch (err) {
    alert("Error de conexión");
    boton.disabled = false;
    boton.textContent = textoOriginal;
  }
}

function reproducirVoz(texto, lang) {
  window.speechSynthesis.cancel();
  const mensaje = new SpeechSynthesisUtterance(texto);
  mensaje.lang = lang;
  mensaje.rate = velocidadVoz;
  window.speechSynthesis.speak(mensaje);
}

function ocultarBotones() {
  btnRepetir.style.display = "none";
  btnVelocidad.style.display = "none";
  btnTelegram.style.display = "none";
  btnTelegram.disabled = false;
  btnTelegram.textContent = "✈️ Telegram";
}

function mostrarBotones() {
  btnRepetir.style.display = "inline-block";
  btnVelocidad.style.display = "inline-block";
  btnVelocidad.textContent = velocidadVoz === 0.95 ? "🐇 1.0x" : "🐢 0.65x";
  btnTelegram.style.display = "inline-block";
}

function guardarEnHistorial(origen, destino, dir) {
  historial.unshift({ origen, destino, dir });
  if (historial.length > 5) historial.pop();
  localStorage.setItem("historial_traductor", JSON.stringify(historial));
  renderizarHistorial();
}

function renderizarHistorial() {
  if (historial.length === 0) {
    contenedorHistorial.style.display = "none";
    return;
  }
  contenedorHistorial.style.display = "block";
  listaHistorial.innerHTML = "";

  historial.forEach((item) => {
    const div = document.createElement("div");
    div.className = "item-historial";

    const divOrigen = document.createElement("div");
    divOrigen.className = "hist-origen";
    divOrigen.textContent = item.origen;

    const divDestino = document.createElement("div");
    divDestino.className = "hist-destino";
    divDestino.textContent = item.destino;

    const divBotones = document.createElement("div");
    divBotones.className = "hist-botones";

    const btnAudio = document.createElement("button");
    btnAudio.className = "btn-mini";
    btnAudio.textContent = "🔊 Escuchar";
    btnAudio.onclick = () => {
      reproducirVoz(item.destino, item.dir === "es-en" ? "en-US" : "es-MX");
    };

    const btnTg = document.createElement("button");
    btnTg.className = "btn-mini btn-mini-tg";
    btnTg.textContent = "✈️ Telegram";
    btnTg.onclick = () => {
      enviarATelegram(item.origen, item.destino, item.dir, btnTg);
    };

    divBotones.appendChild(btnAudio);
    divBotones.appendChild(btnTg);
    div.appendChild(divOrigen);
    div.appendChild(divDestino);
    div.appendChild(divBotones);
    listaHistorial.appendChild(div);
  });
}

renderizarHistorial();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js")
    .then(() => console.log("Service Worker registrado"))
    .catch((err) => console.log("Error al registrar SW:", err));
}
