# Panquehue Aventura

Sitio web 3D de Panquehue Aventura, agrupación de Panquehue (valle del Aconcagua, Chile) que organiza salidas en bicicleta y a pie. Muestra los paseos y da a conocer a la comunidad.

Al bajar por la página, la cámara vuela por un valle 3D siguiendo a un grupo de ciclistas, del amanecer a la noche. El paisaje es una interpretación, no un mapa.

## Ver el sitio

Abre `index.html` con doble clic. No hay nada que instalar ni compilar.

Se necesita internet para las letras de Google Fonts; sin conexión se usan letras del sistema. Si el navegador no puede mostrar 3D, el recorrido se ve en imágenes. Suele arreglarse activando la aceleración por hardware (en Chrome: Configuración, Sistema) y reiniciando el navegador.

## Archivos

| Archivo | Qué contiene |
| --- | --- |
| `index.html` | Textos, secciones y enlaces |
| `estilo.css` | Colores, letras y adaptación a celular |
| `valle.js` | Escena 3D: terreno, ciclistas, cámara y hora del día |
| `musica.js` | Botones para poner y silenciar la música |
| `musica.mp3` | Música de fondo (1:37, se repite) |
| `three.min.js` | Librería three.js 0.149 (licencia MIT). No se edita |
| `logo.png` | Logo, sacado de Instagram en baja resolución |
| `fotos/` | Fotos de la sección "Qué hacemos" |
| `vistas/` | Imágenes del recorrido (0 a 8, en orden) para navegadores que no pueden mostrar 3D |
| `LEEME.txt` | Remite a este archivo |

## Orden de la página

1. Portada
2. Quiénes somos
3. Recorrido: Interior de Palomar, Humedales y río Aconcagua, El Chorro, Parque La Giganta, Puente colgante de Catemu y Cuesta Chagres
4. Qué hacemos, con fotos
5. Otros rincones que hemos recorrido
6. Antes de salir, con los datos para visitar Parque La Giganta
7. Súmate

## Cambios frecuentes

- **Un texto:** búscalo en `index.html` y edítalo ahí.
- **Una foto:** reemplaza el archivo en `fotos/` con el mismo nombre. Si muestra otra cosa, cambia también su `alt` y su `figcaption` en `index.html`. Conviene que mida unos 1000 px en su lado mayor.
- **El logo:** reemplaza `logo.png` por una imagen cuadrada con fondo transparente.
- **La música:** reemplaza `musica.mp3` por otro archivo con el mismo nombre. Usa solo música con permiso. El volumen es `VOLUMEN`, al inicio de `musica.js`. La música parte al tocar un botón porque los navegadores no dejan que suene sola.
- **Los colores:** están al inicio de `estilo.css`, en `--verde`, `--verde2`, `--crema` y `--naranja`. Algunos tonos secundarios están escritos directamente más abajo.
- **La cámara o la hora del día de una parada:** edita su línea en la lista `G` de `valle.js`. Cada línea indica, en orden: posición de la cámara, punto al que mira, posición de los ciclistas en el camino, colores del cielo y de la luz, intensidades, y dirección de la luz y del sol.

### Agregar o quitar una parada

Las paradas de `index.html`, los puntos del menú lateral y las líneas de `G` van en el mismo orden, así que hay que cambiar los tres:

1. En `index.html`, la `<section class="parada">`.
2. En `index.html`, su enlace dentro de `<nav id="ruta">`.
3. En `valle.js`, su línea en `G`. La última línea es la noche y no tiene sección propia.

Agrega o quita también su imagen en `vistas/`, renumera las demás y ajusta el `9` de `usarVistas()`.

Después ajusta en `valle.js` los números que dependen de la cantidad de paradas: el `7` de `marcar()`, y en `dibujar()` los `paso(7, 8, p)`, `paso(7, 7.8, p)` y `p > 5.5`.

## Publicar

Sube la carpeta completa a un hosting de sitios estáticos, como Netlify o GitHub Pages. `index.html` debe quedar en la raíz.

## Antes de publicar

- [ ] Revisar los textos con el grupo, en especial "Quiénes somos" y los consejos de "Antes de salir".
- [ ] Sumar un contacto directo. Hoy solo está Instagram, y el perfil es privado.
- [ ] Reemplazar el logo por el original en buena calidad.
- [ ] Tener permiso de las personas que aparezcan en fotos nuevas. Las seis actuales no muestran rostros reconocibles.
- [ ] Confirmar horarios y precios de Parque La Giganta, consultados en diciembre de 2026.
- [ ] Probar el recorrido en un celular real.

## Fuentes

- Música: tema original creado por computador para este sitio, con guitarra, flauta, río y pájaros sintetizados. No usa grabaciones ni canciones de terceros
- Textos, frases y fotos: publicaciones de [@panquehueaventura](https://www.instagram.com/panquehueaventura/)
- Parque La Giganta: [parquelagiganta.cl](https://parquelagiganta.cl/pages/informacion-visitantes)
- Ruta a la cumbre: [Andeshandbook](https://www.andeshandbook.org/montanismo/ruta/1633/la_giganta_via_parque_la_giganta)
- Significado de "Panquehue": [Hispanopedia](https://es.hispanopedia.com/wiki/Panquehue)
