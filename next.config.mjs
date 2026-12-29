/** @type {import('next').NextConfig} */
const nextConfig = {
  // Nomes de classe iguais no servidor e no navegador
  compiler: { styledComponents: true },
  // Não gerar AGENTS.md no repositório
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
