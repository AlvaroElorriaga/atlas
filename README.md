# Atlas

Mi mapa de viajes: países visitados, % del mundo conocido, ciudades con fotos, imprescindibles (UNESCO y 7 maravillas), pasaporte, logros y estadísticas.

- App web instalable (PWA) para iPhone e iPad: React + TypeScript + Vite.
- Datos en Firebase (Authentication con email y contraseña, Firestore en Europa, plan gratuito). Las fotos se guardan reducidas (~200 KB) dentro de Firestore.
- Mientras `src/firebase.ts` no tenga la configuración, funciona en **modo prueba** y guarda todo solo en el dispositivo.
- Se publica sola en GitHub Pages con `.github/workflows/deploy.yml` al subir cambios.

## Datos incluidos (`public/data`)
- Países y territorios: Natural Earth (dominio público) y `world-countries` (ODbL).
- Ciudades de más de 15.000 habitantes: GeoNames (CC BY 4.0).
- Patrimonio Mundial: lista de la UNESCO.
Se regeneran con `scripts/build_data.py`.

## Desarrollo
```
npm install
npm run dev      # servidor local
npm test         # pruebas
npm run build    # versión para publicar
```
