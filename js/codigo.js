// ==========================================================
// Configuración del formulario
// ==========================================================
// Hay dos formas de recibir las consultas:
//
// 1) Google (recomendada): un script en la cuenta de Google de la empresa que
//    guarda cada consulta en una planilla y la reenvía por mail. Si se pega acá
//    la URL del script, se usa esta opción. (Ver instrucciones aparte).
// 2) FormSubmit (https://formsubmit.co): se usa si GOOGLE_SCRIPT_URL está vacío.
//    La primera vez que alguien envíe el formulario, FormSubmit manda un correo
//    de activación a CORREO_DESTINO; hay que confirmarlo una sola vez.
//
// MODO DEMO: mientras MODO_DEMO sea true, el formulario NO manda nada a ningún
// lado: valida los datos y muestra "Solicitud enviada" como si hubiera salido.
// Para que empiece a enviar de verdad, cambiar a:  var MODO_DEMO = false;
var MODO_DEMO = true;
var GOOGLE_SCRIPT_URL = '';
var CORREO_DESTINO = 'ingenieria@pulseprosrl.com';
var WHATSAPP = '541168553410';
var ENDPOINT_FORMSUBMIT = 'https://formsubmit.co/ajax/' + CORREO_DESTINO;

var TIEMPO_MINIMO = 3000;   // ms: tiempo mínimo desde que carga la página hasta que sale el envío
var TIEMPO_ESPERA = 15000;  // ms: si el servicio no responde, se ofrecen alternativas

// Año del footer
var anio = document.getElementById('anio');
if (anio) {
    anio.textContent = new Date().getFullYear();
}

var movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ==========================================================
// Secciones ocultas: sus links del menú y del footer se ocultan solos
// ==========================================================
document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    var destino = document.getElementById(link.getAttribute('href').slice(1));
    if (destino && destino.hidden) {
        var item = link.closest('li') || link;
        item.hidden = true;
    }
});

// ==========================================================
// Navegación sin "#seccion" en la URL
// ==========================================================
var menu = document.getElementById('menu');
var colapsable = (menu && window.bootstrap) ? bootstrap.Collapse.getOrCreateInstance(menu, { toggle: false }) : null;

var cabecera = document.querySelector('.cabecera');
var correccion = null;

// Guarda el alto de la cabecera para que la portada ocupe justo el resto de la pantalla
function medirCabecera() {
    if (cabecera) {
        var alto = cabecera.offsetHeight;
        if (menu && menu.classList.contains('show')) {
            alto -= menu.offsetHeight;
        }
        document.documentElement.style.setProperty('--alto-cabecera', alto + 'px');
    }
}
medirCabecera();
window.addEventListener('resize', medirCabecera);
window.addEventListener('load', medirCabecera);

// Posición exacta de la sección, descontando la barra del menú
function posicionDe(destino) {
    if (destino.id === 'inicio') {
        return 0;
    }
    // Altura de la cabecera fija, sin contar el menú desplegado del celular
    var alturaHeader = cabecera ? cabecera.offsetHeight : 0;
    if (menu && menu.classList.contains('show')) {
        alturaHeader -= menu.offsetHeight;
    }
    return Math.max(0, destino.getBoundingClientRect().top + window.scrollY - alturaHeader);
}

function irASeccion(id, suave) {
    var destino = document.getElementById(id);
    if (!destino) {
        return;
    }
    var comportamiento = (suave && !movimientoReducido) ? 'smooth' : 'instant';

    window.scrollTo({ top: posicionDe(destino), behavior: comportamiento });

    // Al terminar, si quedó corto (algo se movió en el medio) se corrige
    clearTimeout(correccion);
    correccion = setTimeout(function () {
        var objetivo = posicionDe(destino);
        var maximo = document.documentElement.scrollHeight - window.innerHeight;
        if (Math.abs(window.scrollY - Math.min(objetivo, maximo)) > 2) {
            window.scrollTo({ top: objetivo, behavior: 'instant' });
        }
    }, comportamiento === 'smooth' ? 900 : 50);
}

document.addEventListener('click', function (evento) {
    var link = evento.target.closest('a[href^="#"]');
    if (!link) {
        return;
    }
    var id = link.getAttribute('href').slice(1);
    if (!id || !document.getElementById(id)) {
        return;
    }
    evento.preventDefault();
    irASeccion(id, true);

    // En celulares, cierra el menú al tocar un link
    if (colapsable && menu.classList.contains('show')) {
        colapsable.hide();
    }
});

// En celulares, el menú desplegado se cierra al tocar en cualquier otro lugar
document.addEventListener('click', function (evento) {
    if (!colapsable || !menu.classList.contains('show')) {
        return;
    }
    var dentroDelMenu = menu.contains(evento.target);
    var enElBoton = evento.target.closest('.navbar-toggler');
    if (!dentroDelMenu && !enElBoton) {
        colapsable.hide();
    }
});

// Si alguien entra con un link del estilo pagina/#contacto, se lo lleva ahí y se limpia la URL
if (location.hash) {
    var idInicial = decodeURIComponent(location.hash.slice(1));
    history.replaceState(null, '', location.pathname + location.search);
    window.addEventListener('load', function () {
        irASeccion(idInicial, false);
    });
}

// ==========================================================
// Video de fondo
// ==========================================================
var video = document.getElementById('hero-video');

if (video) {
    // El video se muestra siempre. Solo cambia la calidad según la pantalla y la conexión
    var conexion = navigator.connection || {};
    var conexionLenta = conexion.saveData || /(^|-)2g$/.test(conexion.effectiveType || '');

    video.muted = true;
    video.defaultMuted = true;

    function reproducir() {
        if (video.src && video.paused) {
            video.play().catch(function () { /* se reintenta con la próxima interacción */ });
        }
    }

    // El video empieza a bajar recién cuando el resto de la página terminó de cargar,
    // así no le saca velocidad al texto y a las imágenes. Mientras tanto se ve la imagen fija.
    function cargarVideo() {
        if (conexionLenta) {
            video.src = video.dataset.srcMinimo;
        } else if (window.innerWidth > 900) {
            video.src = video.dataset.srcGrande;
        } else {
            video.src = video.dataset.srcChico;
        }
        reproducir();
    }

    if (document.readyState === 'complete') {
        cargarVideo();
    } else {
        window.addEventListener('load', cargarVideo);
    }
    video.addEventListener('canplay', reproducir);

    // Algunos celulares (ej: iPhone en ahorro de batería) bloquean la reproducción automática:
    // apenas la persona toca o desplaza la página, arranca
    ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(function (tipo) {
        window.addEventListener(tipo, reproducir, { passive: true });
    });

    // Si el navegador lo pausa (ej: al volver a la pestaña), se reanuda solo
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) {
            reproducir();
        }
    });
}

// ==========================================================
// Contadores de la sección Números
// ==========================================================
var contadores = document.querySelectorAll('.contar');

function animarContador(elemento) {
    var hasta = Number(elemento.dataset.hasta);
    if (movimientoReducido) {
        elemento.textContent = hasta;
        return;
    }
    var duracion = 1500;
    var inicio = null;

    function cuadro(tiempo) {
        if (!inicio) {
            inicio = tiempo;
        }
        var avance = Math.min((tiempo - inicio) / duracion, 1);
        var suavizado = 1 - Math.pow(1 - avance, 3);
        elemento.textContent = Math.round(hasta * suavizado);
        if (avance < 1) {
            requestAnimationFrame(cuadro);
        }
    }
    requestAnimationFrame(cuadro);
}

if (contadores.length && 'IntersectionObserver' in window) {
    var observadorContadores = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
            if (entrada.isIntersecting) {
                animarContador(entrada.target);
                observadorContadores.unobserve(entrada.target);
            }
        });
    }, { threshold: 0.5 });

    contadores.forEach(function (contador) {
        observadorContadores.observe(contador);
    });
} else {
    contadores.forEach(function (contador) {
        contador.textContent = contador.dataset.hasta;
    });
}

// ==========================================================
// Mapas de las sedes (se cargan recién cuando están por verse)
// ==========================================================
var mapas = document.querySelectorAll('#sedes:not([hidden]) .sede-mapa');

function cargarMapa(contenedor) {
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.google.com/maps?q=' + encodeURIComponent(contenedor.dataset.direccion) + '&z=15&output=embed';
    iframe.title = 'Mapa: ' + contenedor.dataset.direccion;
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    contenedor.appendChild(iframe);
}

if (mapas.length && 'IntersectionObserver' in window) {
    var observadorMapas = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
            if (entrada.isIntersecting) {
                cargarMapa(entrada.target);
                observadorMapas.unobserve(entrada.target);
            }
        });
    }, { rootMargin: '300px' });

    mapas.forEach(function (mapa) {
        observadorMapas.observe(mapa);
    });
} else {
    mapas.forEach(cargarMapa);
}

// ==========================================================
// Obras: filtros por tipo
// ==========================================================
var filtros = document.querySelectorAll('.filtro');

filtros.forEach(function (boton) {
    boton.setAttribute('aria-pressed', boton.classList.contains('activo') ? 'true' : 'false');
    boton.addEventListener('click', function () {
        var elegido = boton.dataset.filtro;
        filtros.forEach(function (otro) {
            otro.classList.toggle('activo', otro === boton);
            otro.setAttribute('aria-pressed', otro === boton ? 'true' : 'false');
        });
        document.querySelectorAll('.grilla-obras [data-categoria]').forEach(function (columna) {
            columna.hidden = elegido !== 'todas' && columna.dataset.categoria !== elegido;
        });
    });
});

// ==========================================================
// Obras: galería de fotos
// ==========================================================
var modalGaleria = document.getElementById('galeria');

if (modalGaleria && window.bootstrap) {
    var galeria = bootstrap.Modal.getOrCreateInstance(modalGaleria);
    var carruselGaleria = document.getElementById('galeria-carrusel');
    var diapositivas = carruselGaleria.querySelector('.carousel-inner');
    var tituloGaleria = document.getElementById('galeria-titulo');
    var leyendaGaleria = document.getElementById('galeria-leyenda');
    var puntosGaleria = document.getElementById('galeria-puntos');
    var textosGaleria = [];
    var esPasoAPaso = false;

    // Texto de abajo: "Paso 2 de 6 · Encofrado..." o "2 / 5 · Conexión a chiller"
    function mostrarLeyenda(indice) {
        var total = textosGaleria.length;
        var etiqueta = esPasoAPaso ? 'Paso ' + (indice + 1) + ' de ' + total : (indice + 1) + ' / ' + total;
        leyendaGaleria.innerHTML = '';
        var fuerte = document.createElement('strong');
        fuerte.textContent = etiqueta;
        leyendaGaleria.appendChild(fuerte);
        leyendaGaleria.appendChild(document.createTextNode(textosGaleria[indice] || ''));
        puntosGaleria.querySelectorAll('button').forEach(function (punto, i) {
            punto.classList.toggle('activo', i === indice);
            punto.setAttribute('aria-current', i === indice ? 'true' : 'false');
        });
    }

    document.querySelectorAll('.obra[data-fotos]').forEach(function (tarjeta) {
        tarjeta.addEventListener('click', function () {
            var fotos = tarjeta.dataset.fotos.split(',');
            var titulo = tarjeta.dataset.titulo;
            textosGaleria = (tarjeta.dataset.textos || '').split('|');
            esPasoAPaso = tarjeta.dataset.pasos === 'true';

            tituloGaleria.textContent = titulo;
            diapositivas.innerHTML = '';
            puntosGaleria.innerHTML = '';
            fotos.forEach(function (foto, i) {
                var item = document.createElement('div');
                item.className = 'carousel-item' + (i === 0 ? ' active' : '');
                var img = document.createElement('img');
                img.src = foto;
                img.alt = titulo + ': ' + (textosGaleria[i] || 'foto ' + (i + 1));
                img.loading = i === 0 ? 'eager' : 'lazy';
                item.appendChild(img);
                diapositivas.appendChild(item);

                // Un puntito por foto para saltar directo a ese paso
                var punto = document.createElement('button');
                punto.type = 'button';
                punto.setAttribute('aria-label', (esPasoAPaso ? 'Ir al paso ' : 'Ir a la foto ') + (i + 1));
                punto.addEventListener('click', function () {
                    bootstrap.Carousel.getOrCreateInstance(carruselGaleria).to(i);
                });
                puntosGaleria.appendChild(punto);
            });

            // Con una sola foto no hacen falta flechas
            carruselGaleria.querySelectorAll('.carousel-control-prev, .carousel-control-next').forEach(function (flecha) {
                flecha.hidden = fotos.length < 2;
            });
            mostrarLeyenda(0);

            bootstrap.Carousel.getOrCreateInstance(carruselGaleria, { interval: false, touch: true }).to(0);
            galeria.show();
        });
    });

    carruselGaleria.addEventListener('slid.bs.carousel', function (evento) {
        mostrarLeyenda(evento.to);
    });

    // Flechas del teclado para pasar fotos
    modalGaleria.addEventListener('keydown', function (evento) {
        var carrusel = bootstrap.Carousel.getInstance(carruselGaleria);
        // Si el foco está dentro del carrusel, Bootstrap ya maneja las flechas
        if (!carrusel || carruselGaleria.contains(evento.target)) {
            return;
        }
        if (evento.key === 'ArrowRight') {
            carrusel.next();
        } else if (evento.key === 'ArrowLeft') {
            carrusel.prev();
        }
    });
}

// ==========================================================
// Teléfonos alternativos: en computadora aparecen al pasar el mouse;
// en celular, tocando la flechita
// ==========================================================
document.querySelectorAll('.telefono').forEach(function (grupo) {
    var boton = grupo.querySelector('.telefono-mas');
    boton.addEventListener('click', function (evento) {
        evento.stopPropagation();
        var abierto = grupo.classList.toggle('abierto');
        boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
});

document.addEventListener('click', function (evento) {
    document.querySelectorAll('.telefono.abierto').forEach(function (grupo) {
        if (!grupo.contains(evento.target)) {
            grupo.classList.remove('abierto');
            grupo.querySelector('.telefono-mas').setAttribute('aria-expanded', 'false');
        }
    });
});

// ==========================================================
// Datos de contacto: al tocarlos se copian al portapapeles
// ==========================================================
function copiarTexto(texto) {
    // Forma moderna (necesita https o localhost)
    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(texto);
    }
    // Forma vieja, para navegadores o páginas sin https
    return new Promise(function (resolver, rechazar) {
        var campo = document.createElement('textarea');
        campo.value = texto;
        campo.setAttribute('readonly', '');
        campo.style.position = 'fixed';
        campo.style.opacity = '0';
        document.body.appendChild(campo);
        campo.select();
        var ok = false;
        try {
            ok = document.execCommand('copy');
        } catch (e) { /* no se pudo */ }
        document.body.removeChild(campo);
        if (ok) {
            resolver();
        } else {
            rechazar();
        }
    });
}

var avisoCopiado = null;
var temporizadorCopiado = null;

// Cartelito "¡Copiado!" arriba del elemento tocado
function mostrarCopiado(elemento, salioBien) {
    if (!avisoCopiado) {
        avisoCopiado = document.createElement('span');
        avisoCopiado.className = 'copiado-aviso';
        avisoCopiado.setAttribute('role', 'status');
        document.body.appendChild(avisoCopiado);
    }
    avisoCopiado.innerHTML = salioBien
        ? '<i class="fa-solid fa-check"></i> ¡Copiado!'
        : 'No se pudo copiar';
    avisoCopiado.classList.toggle('error', !salioBien);

    var r = elemento.getBoundingClientRect();
    avisoCopiado.style.left = (r.left + r.width / 2) + 'px';
    avisoCopiado.style.top = Math.max(8, r.top - 38) + 'px';

    avisoCopiado.classList.remove('visible');
    void avisoCopiado.offsetWidth;   // reinicia la animación si se toca varias veces seguidas
    avisoCopiado.classList.add('visible');

    clearTimeout(temporizadorCopiado);
    temporizadorCopiado = setTimeout(function () {
        avisoCopiado.classList.remove('visible');
    }, 1600);
}

document.querySelectorAll('.copiable').forEach(function (elemento) {
    elemento.addEventListener('click', function (evento) {
        evento.preventDefault();
        copiarTexto(elemento.dataset.copiar)
            .then(function () {
                mostrarCopiado(elemento, true);
            })
            .catch(function () {
                mostrarCopiado(elemento, false);
            });
    });
});

// Si la página se mueve, el cartelito se esconde (para que no quede flotando en otro lado)
window.addEventListener('scroll', function () {
    if (avisoCopiado) {
        avisoCopiado.classList.remove('visible');
    }
}, { passive: true });

// ==========================================================
// Botón para volver arriba
// ==========================================================
var volverArriba = document.getElementById('volver-arriba');

if (volverArriba) {
    function actualizarVolverArriba() {
        volverArriba.classList.toggle('visible', window.scrollY > 500);
    }
    window.addEventListener('scroll', actualizarVolverArriba, { passive: true });
    actualizarVolverArriba();

    volverArriba.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: movimientoReducido ? 'instant' : 'smooth' });
    });
}

// ==========================================================
// Mensaje de bienvenida
// ==========================================================
// Aparece una vez por visita (si se cierra la pestaña y se vuelve a entrar,
// aparece de nuevo). Se cierra solo, con Aceptar, con la cruz, con Escape o
// tocando en cualquier lugar.
var bienvenida = document.getElementById('bienvenida');
var DURACION_BIENVENIDA = 3500;   // ms que queda abierta antes de cerrarse sola

if (bienvenida) {
    var yaSeMostro = false;
    try {
        yaSeMostro = sessionStorage.getItem('pulsepro-bienvenida') === 'si';
    } catch (e) { /* sin almacenamiento: se muestra igual */ }

    if (!yaSeMostro) {
        var horaActual = new Date().getHours();
        var saludo = horaActual < 12 ? '¡Buen día!' : (horaActual < 20 ? '¡Buenas tardes!' : '¡Buenas noches!');
        var fecha = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');

        document.getElementById('bienvenida-titulo').textContent = saludo;
        document.getElementById('bienvenida-fecha').textContent = 'Hoy es ' + fecha + '.';
        bienvenida.style.setProperty('--bienvenida-duracion', DURACION_BIENVENIDA + 'ms');

        var temporizadorBienvenida = null;
        var cerrada = false;

        function teclaBienvenida(evento) {
            if (evento.key === 'Escape') {
                cerrarBienvenida();
            }
        }

        function cerrarBienvenida() {
            if (cerrada) {
                return;
            }
            cerrada = true;
            clearTimeout(temporizadorBienvenida);
            bienvenida.classList.remove('visible');
            document.removeEventListener('keydown', teclaBienvenida);
            // Espera a que termine el desvanecido antes de sacarla del todo
            setTimeout(function () {
                bienvenida.hidden = true;
            }, movimientoReducido ? 0 : 450);
        }

        bienvenida.hidden = false;
        // Dos cuadros después, para que se note la transición de aparición
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                bienvenida.classList.add('visible');
            });
        });

        bienvenida.addEventListener('click', cerrarBienvenida);
        document.addEventListener('keydown', teclaBienvenida);
        temporizadorBienvenida = setTimeout(cerrarBienvenida, DURACION_BIENVENIDA);
        bienvenida.querySelector('.bienvenida-aceptar').focus({ preventScroll: true });

        try {
            sessionStorage.setItem('pulsepro-bienvenida', 'si');
        } catch (e) { /* nada */ }
    }
}

// ==========================================================
// Formulario de contacto
// ==========================================================
var formulario = document.getElementById('formulario');

if (formulario) {
    var aviso = document.getElementById('aviso-formulario');
    var botonEnviar = document.getElementById('boton-enviar');
    var contador = document.getElementById('contador');
    var campoMensaje = formulario.elements.mensaje;
    var campoEmail = formulario.elements.email;
    var trampa = formulario.elements._honey;
    var cargaPagina = Date.now();
    var enviando = false;
    var CLAVE_BORRADOR = 'pulsepro-borrador';
    var CAMPOS_BORRADOR = ['nombre', 'empresa', 'email', 'telefono', 'servicio', 'zona', 'mensaje'];

    // Contador de caracteres
    function actualizarContador() {
        var largo = campoMensaje.value.length;
        var maximo = campoMensaje.maxLength;
        contador.textContent = largo + ' / ' + maximo;
        contador.classList.toggle('cerca', largo > maximo * 0.9);
    }

    // Correo: además de lo que valida el navegador, exige un dominio con punto (ej: .com)
    function validarEmail() {
        var valor = campoEmail.value.trim();
        if (valor !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor)) {
            campoEmail.setCustomValidity('Correo inválido');
        } else {
            campoEmail.setCustomValidity('');
        }
    }

    // Marca un campo como válido o inválido (solo en rojo, sin tildes verdes)
    function revisarCampo(campo) {
        if (campo === campoEmail) {
            validarEmail();
        }
        var valido = campo.checkValidity();
        campo.classList.toggle('is-invalid', !valido);
        return valido;
    }

    function camposAValidar() {
        return formulario.querySelectorAll('input:not([name=_honey]), textarea');
    }

    // --- Borrador: si el usuario recarga o cierra sin querer, no pierde lo escrito ---
    function guardarBorrador() {
        var datos = {};
        CAMPOS_BORRADOR.forEach(function (nombre) {
            datos[nombre] = formulario.elements[nombre].value;
        });
        try {
            localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(datos));
        } catch (e) { /* almacenamiento no disponible: no pasa nada */ }
    }

    function cargarBorrador() {
        try {
            var datos = JSON.parse(localStorage.getItem(CLAVE_BORRADOR));
            if (datos) {
                CAMPOS_BORRADOR.forEach(function (nombre) {
                    if (typeof datos[nombre] === 'string') {
                        formulario.elements[nombre].value = datos[nombre];
                    }
                });
            }
        } catch (e) { /* borrador inexistente o dañado */ }
    }

    function borrarBorrador() {
        try {
            localStorage.removeItem(CLAVE_BORRADOR);
        } catch (e) { /* nada */ }
    }

    // --- Avisos ---
    function mostrarAviso(tipo, html) {
        aviso.className = 'aviso aviso-' + tipo;
        aviso.innerHTML = html;
    }

    function ocultarAviso() {
        aviso.className = 'aviso d-none';
        aviso.innerHTML = '';
    }

    // Evita que lo que escribe el usuario se interprete como HTML
    function escapar(texto) {
        var div = document.createElement('div');
        div.textContent = texto;
        return div.innerHTML;
    }

    function estadoBoton(cargando) {
        botonEnviar.disabled = cargando;
        botonEnviar.querySelector('.texto-boton').textContent = cargando ? 'Enviando…' : 'Solicitar cotización';
        botonEnviar.querySelector('.spinner-border').classList.toggle('d-none', !cargando);
    }

    function textoConsulta(datos) {
        var texto = 'Hola, soy ' + datos.nombre;
        if (datos.empresa) {
            texto += ' (' + datos.empresa + ')';
        }
        texto += '.\n\n' + datos.mensaje + '\n';
        if (datos.servicio) {
            texto += '\nServicio: ' + datos.servicio;
        }
        if (datos.zona) {
            texto += '\nUbicación: ' + datos.zona;
        }
        texto += '\nCorreo: ' + datos.email;
        if (datos.telefono) {
            texto += '\nTeléfono: ' + datos.telefono;
        }
        return texto;
    }

    var exito = document.getElementById('exito-formulario');

    // Reemplaza el formulario por el recuadro de éxito, del mismo alto, para que la sección no se achique
    function mostrarExito(nombre) {
        var alto = formulario.offsetHeight;
        ocultarAviso();
        document.getElementById('exito-texto').textContent =
            'Gracias, ' + nombre + '. Recibimos tu pedido y un responsable técnico se va a comunicar con vos a la brevedad.';
        exito.style.minHeight = alto + 'px';
        formulario.classList.add('d-none');
        exito.hidden = false;
        exito.focus({ preventScroll: true });
    }

    document.getElementById('otra-consulta').addEventListener('click', function () {
        formulario.reset();
        actualizarContador();
        camposAValidar().forEach(function (campo) {
            campo.classList.remove('is-invalid');
        });
        exito.hidden = true;
        formulario.classList.remove('d-none');
        formulario.elements.nombre.focus();
    });

    // Si el servicio falla, el mensaje no se pierde: se ofrece mandarlo por otra vía
    function mostrarError(datos) {
        var texto = textoConsulta(datos);
        var urlWhatsapp = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto);
        var urlCorreo = 'mailto:' + CORREO_DESTINO +
            '?subject=' + encodeURIComponent('Consulta web de ' + datos.nombre) +
            '&body=' + encodeURIComponent(texto);

        mostrarAviso('error',
            '<p>No pudimos enviar tu consulta en este momento. Tus datos siguen en el formulario, así que podés reintentar, o mandarla directamente por otra vía:</p>' +
            '<div class="acciones">' +
            '<a href="' + urlWhatsapp + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> Enviar por WhatsApp</a>' +
            '<a href="' + urlCorreo + '"><i class="fa-regular fa-envelope"></i> Enviar por correo</a>' +
            '</div>');
    }

    // Nombre de cada campo, para el resumen de errores
    var NOMBRES_CAMPOS = {
        nombre: 'Nombre',
        email: 'Correo electrónico',
        telefono: 'Teléfono',
        mensaje: '¿Qué necesitás?'
    };

    // Explica por qué un campo no es válido
    function motivoError(campo) {
        var v = campo.validity;
        if (v.valueMissing) {
            return 'falta completar';
        }
        if (v.tooShort) {
            return 'es muy corto (mínimo ' + campo.minLength + ' caracteres)';
        }
        if (v.patternMismatch) {
            return 'tiene caracteres no permitidos';
        }
        return 'no es válido';
    }

    function mostrarResumenErrores(campos) {
        var items = campos.map(function (campo) {
            var nombre = NOMBRES_CAMPOS[campo.name] || campo.name;
            return '<li><strong>' + escapar(nombre) + '</strong>: ' + motivoError(campo) + '</li>';
        }).join('');
        mostrarAviso('error', '<p>No pudimos enviar la solicitud. Revisá estos datos:</p><ul>' + items + '</ul>');
    }

    // --- Eventos ---
    formulario.addEventListener('input', function (evento) {
        var campo = evento.target;
        if (campo === campoMensaje) {
            actualizarContador();
        }
        // Si el campo ya estaba marcado en rojo, se revisa mientras escribe para sacar el error apenas se corrige
        if (campo.classList.contains('is-invalid')) {
            revisarCampo(campo);
        }
        if (campo.name !== '_honey') {
            guardarBorrador();
        }
    });

    // Al salir de un campo con algo escrito se avisa si está mal (no se marcan campos vacíos antes de enviar)
    formulario.addEventListener('focusout', function (evento) {
        var campo = evento.target;
        if ((campo.tagName === 'INPUT' || campo.tagName === 'TEXTAREA') && campo.name !== '_honey' && campo.value.trim() !== '') {
            revisarCampo(campo);
        }
    });

    formulario.addEventListener('submit', function (evento) {
        evento.preventDefault();
        if (enviando) {
            return;
        }

        // Limpia espacios de más antes de validar
        CAMPOS_BORRADOR.forEach(function (nombre) {
            formulario.elements[nombre].value = formulario.elements[nombre].value.trim();
        });

        var conError = [];
        camposAValidar().forEach(function (campo) {
            if (!revisarCampo(campo)) {
                conError.push(campo);
            }
        });

        if (conError.length) {
            mostrarResumenErrores(conError);
            conError[0].focus();
            return;
        }
        ocultarAviso();

        var datos = {
            nombre: formulario.elements.nombre.value,
            empresa: formulario.elements.empresa.value,
            email: formulario.elements.email.value,
            telefono: formulario.elements.telefono.value,
            servicio: formulario.elements.servicio.value,
            zona: formulario.elements.zona.value,
            mensaje: formulario.elements.mensaje.value
        };

        // Anti-spam: si se completó el campo trampa es un bot => se simula éxito sin enviar nada
        if (trampa.value !== '') {
            mostrarExito(datos.nombre);
            return;
        }

        enviando = true;
        estadoBoton(true);
        ocultarAviso();

        // Un envío instantáneo no se descarta (podría ser alguien con el borrador ya cargado), solo se demora
        var demora = Math.max(0, TIEMPO_MINIMO - (Date.now() - cargaPagina));
        setTimeout(function () {
            enviar(datos);
        }, demora);
    });

    // Arma el pedido según el servicio configurado arriba
    function pedidoEnvio(datos, senal) {
        var campos = {
            Nombre: datos.nombre,
            Empresa: datos.empresa || '-',
            Correo: datos.email,
            'Teléfono': datos.telefono || '-',
            Servicio: datos.servicio || '-',
            'Ubicación': datos.zona || '-',
            Mensaje: datos.mensaje
        };

        if (GOOGLE_SCRIPT_URL) {
            // Envío "simple" (sin encabezados especiales) para que Google lo acepte desde otro dominio
            return fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                body: new URLSearchParams(campos),
                signal: senal
            });
        }

        campos._replyto = datos.email;
        campos._subject = 'Nueva solicitud de cotización de ' + datos.nombre;
        campos._template = 'table';
        campos._captcha = 'false';
        campos._honey = trampa.value;

        return fetch(ENDPOINT_FORMSUBMIT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(campos),
            signal: senal
        });
    }

    function enviar(datos) {
        // MODO DEMO: no se manda nada; se simula un envío exitoso
        if (MODO_DEMO) {
            setTimeout(function () {
                borrarBorrador();
                mostrarExito(datos.nombre);
                enviando = false;
                estadoBoton(false);
            }, 900);
            return;
        }

        var control = new AbortController();
        var espera = setTimeout(function () {
            control.abort();
        }, TIEMPO_ESPERA);

        pedidoEnvio(datos, control.signal)
            .then(function (respuesta) {
                if (!respuesta.ok) {
                    throw new Error('HTTP ' + respuesta.status);
                }
                return respuesta.json();
            })
            .then(function (resultado) {
                if (String(resultado.success) !== 'true') {
                    throw new Error(resultado.message || 'Envío rechazado');
                }
                borrarBorrador();
                mostrarExito(datos.nombre);
            })
            .catch(function () {
                mostrarError(datos);
            })
            .finally(function () {
                clearTimeout(espera);
                enviando = false;
                estadoBoton(false);
            });
    }

    cargarBorrador();
    actualizarContador();
}
