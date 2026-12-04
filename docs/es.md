# smart #1 / #3

Controle su smart #1 / #3 eléctrico en Gladys: batería, autonomía, carga, puertas, cierre y kilometraje.

## Instalación

En Gladys, abra **Integraciones** y la tienda de integraciones externas. Busque **smart #1 / #3** y pulse **Instalar**. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su cuenta smart (la de la app smart). Elija un intervalo de actualización (5 minutos por defecto; intervalos más cortos pueden mantener el coche despierto y descargar su batería de 12 V). Guarde y pulse **Probar la conexión**. La integración solo usa la nube smart: no hay conexión local.

## Uso

Abra la pestaña **Descubrimiento**: cada vehículo de la cuenta se ofrece como dispositivo, con su batería, autonomía, carga, enchufe, cierre, puertas, kilometraje y temperatura interior. Los valores son de solo lectura.

## Escenas y paneles

**Disparadores**: _Carga iniciada_, _Carga terminada_, _Batería baja (menos del 20 %)_, con filtro de vehículo y las variables `battery_level` y `range_km`. **Acción**: _Actualizar un vehículo_ lee el coche ahora y devuelve batería, autonomía y estado de carga. **Widget**: _Vehículos_ muestra batería y autonomía en directo, carga, enchufe y cierre, con un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-smart-1-3/issues). Esta integración no está afiliada a smart Automobile.
