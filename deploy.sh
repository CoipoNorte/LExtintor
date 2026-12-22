#!/usr/bin/env bash
# Ratón Bombero - despliegue a GitHub Pages (Debian/xfce)
# Repo: https://github.com/CoipoNorte/LExtintor
# Publica la build de Vite en la rama gh-pages.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

REPO="https://github.com/CoipoNorte/LExtintor.git"
SITE="https://coiponorte.github.io/LExtintor/"
BRANCH="gh-pages"

echo ""
echo "=========================================="
echo "  RATON BOMBERO  //  despliegue gh-pages"
echo "=========================================="
echo ""

for cmd in node npm git; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "ERROR: '$cmd' es necesario y no se encontro en el PATH."
    exit 1
  fi
done

echo "[1/5] Inicializando repositorio..."
if [ ! -d ".git" ]; then
  git init
  git branch -M main
  git remote add origin "$REPO" 2>/dev/null || true
else
  echo "  Repositorio ya inicializado."
  if git remote get-url origin >/dev/null 2>&1; then
    git remote set-url origin "$REPO"
  else
    git remote add origin "$REPO"
  fi
fi

echo "[1.5/5] Limpiando .git de dist/ para evitar repo duplicado..."
rm -rf dist/.git

echo "[2/5] Instalando dependencias..."
if [ -f "package-lock.json" ]; then
  npm ci
else
  npm install
fi

echo "[3/5] Compilando el juego..."
npm run build

if [ ! -f "dist/index.html" ]; then
  echo "ERROR: no se genero dist/index.html."
  exit 1
fi

echo "[4/5] Publicando dist en la rama $BRANCH..."
npx --yes gh-pages -d dist -b "$BRANCH" -r "$REPO" -m "Deploy Raton Bombero" -f
echo "[5/5] Guardando cambios del codigo (opcional)..."
git add .
if git diff --cached --quiet; then
  echo "       Sin cambios nuevos en el codigo."
else
  git commit -m "Actualiza Raton Bombero" >/dev/null
fi
# Publica los fuentes aunque no haya cambios nuevos.
if ! git push -u -f origin main 2>/dev/null; then
  echo "       Aviso: no se pudieron subir los fuentes; la build si se publico."
fi

echo ""
echo "=========================================="
echo "  LISTO. Juego publicado en:"
echo "  $SITE"
echo ""
echo "  Si es la primera vez, abre:"
echo "  GitHub - Settings - Pages - Branch: $BRANCH - /root"
echo "=========================================="
echo ""

# Abrir la pagina en xfce/Debian (no bloquea si no hay navegador grafico).
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$SITE" >/dev/null 2>&1 &
fi