import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Salida autocontenida para Docker: copia solo lo necesario a .next/standalone
  // y emite un server.js mínimo. Permite imágenes pequeñas sin node_modules.
  output: "standalone",
};

export default nextConfig;
